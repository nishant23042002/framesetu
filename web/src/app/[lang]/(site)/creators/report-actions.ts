"use server";

import { REPORT_REASONS, reportSchema } from "@/lib/creators/report";
import { ipHash } from "@/lib/otp/flow";
import { otpLimitsOn } from "@/lib/otp/limits";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createAnonSupabase } from "@/lib/supabase/anon";

export type ReportResult = { ok: true } | { ok: false; error: "invalid" | "tooMany" | "gone" | "failed" };

/**
 * A report about a public page or one of its photos. Visitors are not signed in, so the server writes the row
 * after its own checks: the thing reported must be on the website, and one visitor (and one page) can only send
 * so many. The browser has no way to write to the reports table.
 */
export async function sendReportAction(input: unknown): Promise<ReportResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const report = parsed.data;
  // A filled trap field is a bot: answer as if it worked and keep nothing.
  if (report.trap) return { ok: true };

  // Read through the public views, so only something a visitor can see can be reported.
  const visitor = createAnonSupabase();
  const view = report.targetType === "creator" ? "public_creators" : "public_portfolio_items";
  const { data: target } = await visitor.from(view).select("id").eq("id", report.targetId).maybeSingle();
  if (!target) return { ok: false, error: "gone" };

  const db = createAdminSupabase();
  if (otpLimitsOn) {
    const limits = [
      { bucket: `report:ip:${await ipHash()}`, max: 5, window: "1 hour" },
      { bucket: `report:target:${report.targetId}`, max: 20, window: "1 day" },
    ];
    for (const limit of limits) {
      const { data, error } = await db.rpc("check_rate_limit", { p_bucket: limit.bucket, p_max: limit.max, p_window: limit.window });
      // If the limiter itself is down, refuse rather than let a flood through.
      if (error || data !== true) return { ok: false, error: "tooMany" };
    }
  }

  const { error } = await db.from("reports").insert({
    target_type: report.targetType,
    target_id: report.targetId,
    reason: REPORT_REASONS[report.reason],
    details: report.details || null,
    reporter_contact: report.contact || null,
  });
  return error ? { ok: false, error: "failed" } : { ok: true };
}
