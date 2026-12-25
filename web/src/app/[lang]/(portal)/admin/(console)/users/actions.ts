"use server";

import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { ROLE_LABEL } from "@/lib/admin/labels";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { cleanName } from "@/lib/auth/person";
import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * People and their roles. Customer and creator follow from what someone does, so only the three team roles are
 * given or taken here. The database keeps at least one admin, whatever this code asks.
 */
const TEAM_ROLES = ["admin", "moderator", "verifier"] as const;
type TeamRole = (typeof TEAM_ROLES)[number];
const chosen = (data: FormData) => data.getAll("role").map(String).filter((r): r is TeamRole => (TEAM_ROLES as readonly string[]).includes(r));

export async function renameUserAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  const name = cleanName(field(data, "full_name", 120));
  if (!isUuid(id)) return refused("That person was not found.");
  if (!name) return refused("Write a name with at least two letters.");
  const who = await staffAction("admin", `/admin/users/${id}`);
  if (who.stop) return who.stop;
  const { data: changed, error } = await who.db.from("profiles").update({ full_name: name }).eq("id", id).select("id");
  return error || !changed?.length ? refused("The name could not be saved.") : done("Name saved.");
}

export async function setRolesAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That person was not found.");
  const who = await staffAction("admin", `/admin/users/${id}`, { sensitive: true });
  if (who.stop) return who.stop;
  const { db } = who;
  const want = chosen(data);
  const { data: rows } = await db.from("user_roles").select("role").eq("user_id", id);
  const have = (rows ?? []).map((r) => r.role).filter((r): r is TeamRole => (TEAM_ROLES as readonly string[]).includes(r));
  const add = want.filter((r) => !have.includes(r));
  const remove = have.filter((r) => !want.includes(r));
  if (add.length === 0 && remove.length === 0) return done("Nothing to change.");

  if (add.length) {
    const { error } = await db.from("user_roles").insert(add.map((role) => ({ user_id: id, role })));
    if (error) return refused("The role could not be given.");
  }
  for (const role of remove) {
    const { error } = await db.from("user_roles").delete().eq("user_id", id).eq("role", role);
    if (error) return refused(error.code === "23514" ? "There has to be at least one admin." : "The role could not be removed.");
  }
  await db.rpc("log_admin_action", {
    p_action: "team roles changed",
    p_target_type: "user",
    p_target_id: id,
    p_after: { added: add, removed: remove },
  });
  return done("Roles saved.");
}

/**
 * Adds someone to the team by email. An account is made if they have none. No email is sent from here: they sign in
 * at /admin/login and the code arrives then.
 */
export async function addTeamMemberAction(data: FormData): Promise<ActionResult> {
  const email = field(data, "email", 254).toLowerCase();
  const name = cleanName(field(data, "full_name", 120));
  const roles = chosen(data);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refused("Enter a valid email address.");
  if (!name) return refused("Write their name.");
  if (roles.length === 0) return refused("Choose at least one role.");
  const who = await staffAction("admin", "/admin/users", { sensitive: true });
  if (who.stop) return who.stop;
  const { db } = who;
  const service = createAdminSupabase();

  const { data: found } = await service.from("profiles").select("id, full_name").eq("email", email).maybeSingle();
  let id = found?.id ?? null;
  if (!id) {
    const { data: created, error } = await service.auth.admin.createUser({ email, email_confirm: false });
    if (error || !created.user) return refused("The account could not be made. Check the address and try again.");
    id = created.user.id;
  }
  if (!found?.full_name) await db.from("profiles").update({ full_name: name }).eq("id", id);

  const { data: has } = await db.from("user_roles").select("role").eq("user_id", id);
  const add = roles.filter((r) => !(has ?? []).some((h) => h.role === r));
  if (add.length) {
    const { error } = await db.from("user_roles").insert(add.map((role) => ({ user_id: id!, role })));
    if (error) return refused("The account is there, but the role could not be given. Open the person and try again.");
  }
  await db.rpc("log_admin_action", { p_action: "team member added", p_target_type: "user", p_target_id: id, p_after: { roles } });
  return done(`${name} is on the team as ${roles.map((r) => ROLE_LABEL[r]).join(", ")}. They sign in at /admin/login.`, `/admin/users/${id}`);
}
