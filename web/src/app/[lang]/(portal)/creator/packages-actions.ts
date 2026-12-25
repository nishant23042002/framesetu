"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/user";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Service packages and prices: what a customer sees as "Wedding day, 12 hours, Rs 45,000". Saved through the
 * creator's own session, so the database rule (a creator writes only their own packages) is the real guard; the
 * checks here give plain messages and keep the data tidy.
 */
export type PackageResult = { ok: true; id: string } | { ok: false; error: string };

const MAX_PACKAGES = 12;

const input = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Give the package a name.").max(120, "Keep the name under 120 characters."),
  description: z.string().trim().max(1000, "Keep the description under 1,000 characters.").default(""),
  /** Whole rupees; empty means "price on request". */
  price: z.string().trim().max(9).default(""),
  hours: z.string().trim().max(5).default(""),
  travel: z.string().trim().max(8).default(""),
  /** One inclusion per line. */
  inclusions: z.string().max(1500).default(""),
  active: z.boolean().default(true),
});

const whole = (v: string): number | null | "bad" => {
  if (v === "") return null;
  const n = Number(v.replace(/[,\s]/g, ""));
  return Number.isInteger(n) && n >= 0 ? n : "bad";
};

export async function savePackageAction(raw: unknown): Promise<PackageResult> {
  const user = await getCurrentUser();
  const p = input.safeParse(raw);
  if (!user || !user.roles.includes("creator")) return { ok: false, error: "Please sign in again." };
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Please check the package." };
  const v = p.data;
  const price = whole(v.price);
  const hours = whole(v.hours);
  const travel = whole(v.travel);
  if (price === "bad") return { ok: false, error: "Write the price as a whole number of rupees, like 15000." };
  if (hours === "bad" || (hours !== null && (hours < 1 || hours > 240))) return { ok: false, error: "Write the hours as a whole number, like 4." };
  if (travel === "bad") return { ok: false, error: "Write the travel charge as a whole number of rupees, or leave it empty." };

  const supabase = await createServerSupabase();
  const { data: creator } = await supabase.from("creators").select("id").eq("user_id", user.id).maybeSingle();
  if (!creator) return { ok: false, error: "There is no creator page for you yet." };

  const inclusions = v.inclusions.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20).map((l) => l.slice(0, 120));
  const row = {
    name: v.name,
    description: v.description || null,
    price_minor: price === null ? null : price * 100,
    duration_minutes: hours === null ? null : hours * 60,
    travel_fee_minor: travel === null ? null : travel * 100,
    inclusions,
    active: v.active,
  };

  if (v.id) {
    const { error } = await supabase.from("packages").update(row).eq("id", v.id).eq("creator_id", creator.id);
    if (error) return { ok: false, error: "Could not save the package. Please try again." };
    revalidatePath("/", "layout");
    return { ok: true, id: v.id };
  }
  const { count } = await supabase.from("packages").select("id", { count: "exact", head: true }).eq("creator_id", creator.id);
  if ((count ?? 0) >= MAX_PACKAGES) return { ok: false, error: `You can add up to ${MAX_PACKAGES} packages.` };
  const { data: last } = await supabase.from("packages").select("sort").eq("creator_id", creator.id).order("sort", { ascending: false }).limit(1);
  const { data, error } = await supabase
    .from("packages")
    .insert({ ...row, creator_id: creator.id, kind: "package", sort: (last?.[0]?.sort ?? 0) + 1 })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Could not save the package. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

export async function deletePackageAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user || !z.uuid().safeParse(id).success) return { ok: false, error: "Please sign in again." };
  const supabase = await createServerSupabase();
  const { data: creator } = await supabase.from("creators").select("id").eq("user_id", user.id).maybeSingle();
  if (!creator) return { ok: false, error: "There is no creator page for you yet." };
  const { error } = await supabase.from("packages").delete().eq("id", id).eq("creator_id", creator.id);
  if (error) return { ok: false, error: "Could not remove the package." };
  revalidatePath("/", "layout");
  return { ok: true };
}
