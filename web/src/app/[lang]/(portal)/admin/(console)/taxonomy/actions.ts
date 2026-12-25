"use server";

import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { slugify } from "@/lib/creators/application";
import { publicSiteChanged } from "@/lib/creators/revalidate";

/**
 * The lists the website is built from: categories, services, styles, occasions, places, search words and budget
 * bands. Admin only, with the admin's own session; the database logs each change. Deleting needs a fresh code, and
 * the database refuses to delete anything still in use.
 */
const HERE = "/admin/taxonomy";
const TABLE = {
  categories: "categories",
  services: "services",
  styles: "styles",
  occasions: "occasions",
  places: "locations",
  budgets: "budget_bands",
} as const;
type Kind = keyof typeof TABLE;
const PLACE_TYPES = ["country", "state", "region", "city", "area"];

export async function taxonomyAction(data: FormData): Promise<ActionResult> {
  const kind = field(data, "kind", 20);
  if (kind === "words") return wordAction(data);
  if (!(kind in TABLE)) return refused("That list was not found.");
  const table = TABLE[kind as Kind];
  const id = field(data, "id", 40);
  const remove = data.has("delete");

  const who = await staffAction("admin", HERE, { sensitive: remove });
  if (who.stop) return who.stop;
  // The six tables share the same shape of question; their column names differ and are chosen below.
  const db = who.db as unknown as {
    from: (t: string) => {
      select: (c: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: Record<string, unknown> | null }> } };
      insert: (row: Record<string, unknown>) => { select: (c: string) => { single: () => Promise<{ data: { id: string } | null; error: { code?: string } | null }> } };
      update: (row: Record<string, unknown>) => { eq: (k: string, v: string) => Promise<{ error: { code?: string } | null }> };
      delete: () => { eq: (k: string, v: string) => Promise<{ error: { code?: string } | null }> };
    };
  };

  if (remove) {
    if (!isUuid(id)) return refused("Choose what to delete.");
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) return refused(error.code === "23503" ? "It is in use. Hide it instead." : "It could not be deleted.");
    publicSiteChanged();
    return done("Deleted.");
  }

  const en = field(data, "name_en", 80);
  const mr = field(data, "name_mr", 80);
  if (!en) return refused("Write the English name.");
  const sort = Number(field(data, "sort", 6) || "0");
  if (!Number.isInteger(sort)) return refused("The order must be a whole number.");

  let existing: Record<string, unknown> | null = null;
  if (id) {
    if (!isUuid(id)) return refused("That entry was not found.");
    existing = (await db.from(table).select("*").eq("id", id).maybeSingle()).data;
    if (!existing) return refused("That entry is not there any more.");
  }
  const nameKey = kind === "budgets" ? "label" : "name";
  const name: Record<string, string> = { ...((existing?.[nameKey] as Record<string, string>) ?? {}), en };
  if (mr) name.mr = mr;
  else delete name.mr;

  const row: Record<string, unknown> = { [nameKey]: name, sort };
  if (kind === "categories" || kind === "places") row.visible = data.has("on");
  else if (kind !== "budgets") row.active = data.has("on");
  const parent = field(data, "parent_id", 40);
  if (kind === "categories" || kind === "places") {
    if (parent && parent === id) return refused("It cannot sit inside itself.");
    row.parent_id = isUuid(parent) ? parent : null;
  }
  const category = field(data, "category_id", 40);
  if (kind === "services" || kind === "budgets") {
    if (!isUuid(category)) return refused("Choose a category.");
    row.category_id = category;
  }
  if (kind === "places") {
    const type = field(data, "type", 20);
    if (!PLACE_TYPES.includes(type)) return refused("Choose what kind of place it is.");
    row.type = type;
  }
  if (kind === "budgets") {
    const min = Number(field(data, "min_rupees", 12));
    const maxText = field(data, "max_rupees", 12);
    const max = maxText ? Number(maxText) : null;
    if (!Number.isInteger(min) || min < 0 || (max !== null && !(Number.isInteger(max) && max > min))) return refused("Enter whole rupees, the upper amount larger than the lower.");
    row.min_minor = min * 100;
    row.max_minor = max === null ? null : max * 100;
    row.is_draft = !data.has("confirmed");
  }

  let rowId = id;
  if (id) {
    const { error } = await db.from(table).update(row).eq("id", id);
    if (error) return refused("It could not be saved.");
  } else {
    if (kind !== "budgets") {
      const slug = slugify(field(data, "slug", 60) || en);
      if (!slug) return refused("Give it a short code using English letters.");
      row.slug = slug;
    }
    const { data: created, error } = await db.from(table).insert(row).select("id").single();
    if (error || !created) return refused(error?.code === "23505" ? "Something with that short code already exists." : "It could not be added.");
    rowId = created.id;
  }

  // A style is offered inside the categories ticked for it.
  if (kind === "styles") {
    const want = data.getAll("category").map(String).filter(isUuid);
    const gone = await who.db.from("category_styles").delete().eq("style_id", rowId);
    const added = want.length ? await who.db.from("category_styles").insert(want.map((category_id) => ({ category_id, style_id: rowId }))) : null;
    if (gone.error || added?.error) return refused("Saved, but the categories for this style could not be. Try again.");
  }
  publicSiteChanged();
  return done(id ? "Saved." : "Added.");
}

/** Search words: "mehndi" leads to Mehendi. */
async function wordAction(data: FormData): Promise<ActionResult> {
  const remove = field(data, "delete", 300);
  const who = await staffAction("admin", HERE, { sensitive: Boolean(remove) });
  if (who.stop) return who.stop;
  if (remove) {
    const [entityType, entityId, ...rest] = remove.split("|");
    const term = rest.join("|");
    const { error } = await who.db.from("synonyms").delete().eq("entity_type", entityType!).eq("entity_id", entityId!).eq("term", term);
    if (error) return refused("It could not be removed.");
    publicSiteChanged();
    return done("Removed.");
  }
  const term = field(data, "term", 60).toLowerCase();
  const [entityType, entityId] = field(data, "target", 80).split("|");
  if (!term) return refused("Write the word people type.");
  if (!entityType || !entityId || !isUuid(entityId)) return refused("Choose what it should lead to.");
  const { error } = await who.db.from("synonyms").insert({ term, entity_type: entityType, entity_id: entityId });
  if (error) return refused(error.code === "23505" ? "That word already leads there." : "It could not be added.");
  publicSiteChanged();
  return done("Added.");
}
