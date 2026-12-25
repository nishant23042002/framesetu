import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Chip, Empty, PageHead, SearchForm, Tabs } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { one, searchTerm } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { createServerSupabase } from "@/lib/supabase/server";
import { taxonomyAction } from "./actions";

export const metadata: Metadata = { title: "Taxonomy and places", robots: { index: false, follow: false } };

const TABS = [
  { id: "categories", label: "Categories", one: "category" },
  { id: "services", label: "Services", one: "service" },
  { id: "styles", label: "Styles", one: "style" },
  { id: "occasions", label: "Occasions", one: "occasion" },
  { id: "places", label: "Places", one: "place" },
  { id: "words", label: "Search words", one: "search word" },
  { id: "budgets", label: "Budget bands", one: "budget band" },
] as const;
type Kind = (typeof TABS)[number]["id"];
const PLACE_TYPES = ["country", "state", "region", "city", "area"];

export default function TaxonomyPage({ searchParams }: PageProps<"/[lang]/admin/taxonomy">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Option = { id: string; name: string };
type Entry = {
  id: string;
  name: string;
  mr: string;
  slug?: string;
  sort: number;
  on: boolean;
  parent?: string | null;
  category?: string;
  type?: string;
  min?: number;
  max?: number | null;
  styleCategories?: string[];
};

async function Body({ searchParams }: { searchParams: PageProps<"/[lang]/admin/taxonomy">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/taxonomy"), locale);
  const q = await searchParams;
  const kind: Kind = TABS.find((t) => t.id === one(q.tab))?.id ?? "categories";
  const term = searchTerm(q.q).toLowerCase();
  const db = await createServerSupabase();

  const [cats, svcs, styles, links, occasions, places, words, budgets] = await Promise.all([
    db.from("categories").select("id, slug, name, sort, visible, parent_id").order("sort"),
    db.from("services").select("id, slug, name, sort, active, category_id").order("sort"),
    db.from("styles").select("id, slug, name, sort, active").order("sort"),
    db.from("category_styles").select("category_id, style_id"),
    db.from("occasions").select("id, slug, name, sort, active").order("sort"),
    db.from("locations").select("id, slug, name, sort, visible, parent_id, type").order("sort"),
    db.from("synonyms").select("term, entity_type, entity_id").order("term"),
    db.from("budget_bands").select("id, label, sort, is_draft, category_id, min_minor, max_minor").order("sort"),
  ]);
  const name = (n: unknown, lang = "en") => (n as Record<string, string> | null)?.[lang] ?? "";
  const option = (rows: { id: string; name: unknown }[] | null): Option[] => (rows ?? []).map((r) => ({ id: r.id, name: name(r.name) }));
  const categories = option(cats.data);
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  const base = (r: { id: string; slug?: string; name: unknown; sort: number }, on: boolean): Entry => ({
    id: r.id,
    slug: r.slug,
    name: name(r.name),
    mr: name(r.name, "mr"),
    sort: r.sort,
    on,
  });
  const entries: Entry[] =
    kind === "categories"
      ? (cats.data ?? []).map((r) => ({ ...base(r, r.visible), parent: r.parent_id }))
      : kind === "services"
        ? (svcs.data ?? []).map((r) => ({ ...base(r, r.active), category: r.category_id }))
        : kind === "styles"
          ? (styles.data ?? []).map((r) => ({ ...base(r, r.active), styleCategories: (links.data ?? []).filter((l) => l.style_id === r.id).map((l) => l.category_id) }))
          : kind === "occasions"
            ? (occasions.data ?? []).map((r) => base(r, r.active))
            : kind === "places"
              ? (places.data ?? []).map((r) => ({ ...base(r, r.visible), parent: r.parent_id, type: r.type }))
              : kind === "budgets"
                ? (budgets.data ?? []).map((r) => ({
                    ...base({ id: r.id, name: r.label, sort: r.sort }, !r.is_draft),
                    category: r.category_id,
                    min: Number(r.min_minor) / 100,
                    max: r.max_minor === null ? null : Number(r.max_minor) / 100,
                  }))
                : [];
  const shown = entries.filter((e) => !term || `${e.name} ${e.mr} ${e.slug ?? ""}`.toLowerCase().includes(term));
  const parents = kind === "categories" ? categories : kind === "places" ? option(places.data) : [];
  const parentName = new Map(parents.map((p) => [p.id, p.name]));

  const targets: { label: string; type: string; items: Option[] }[] = [
    { label: "Categories", type: "category", items: categories },
    { label: "Services", type: "service", items: option(svcs.data) },
    { label: "Styles", type: "style", items: option(styles.data) },
    { label: "Occasions", type: "occasion", items: option(occasions.data) },
    { label: "Places", type: "location", items: option(places.data) },
  ];
  const targetName = new Map(targets.flatMap((t) => t.items.map((i) => [`${t.type}|${i.id}`, i.name] as const)));
  const current = TABS.find((t) => t.id === kind)!;

  const fields = (e?: Entry) => (
    <>
      <input type="hidden" name="kind" value={kind} />
      {e ? <input type="hidden" name="id" value={e.id} /> : null}
      <div className="pt-grid2">
        <label className="pt-field">
          <span>Name (English)</span>
          <input name="name_en" defaultValue={e?.name} maxLength={80} />
        </label>
        <label className="pt-field">
          <span>Name (Marathi, optional)</span>
          <input name="name_mr" defaultValue={e?.mr} maxLength={80} lang="mr" />
        </label>
        {!e && kind !== "budgets" ? (
          <label className="pt-field">
            <span>Short code (optional)</span>
            <input name="slug" maxLength={60} placeholder="made from the name" />
          </label>
        ) : null}
        <label className="pt-field">
          <span>Order (smaller comes first)</span>
          <input name="sort" inputMode="numeric" defaultValue={e?.sort ?? 0} maxLength={6} />
        </label>
        {kind === "services" || kind === "budgets" ? (
          <label className="pt-field">
            <span>Category</span>
            <select name="category_id" defaultValue={e?.category ?? ""}>
              <option value="">Choose</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {kind === "categories" || kind === "places" ? (
          <label className="pt-field">
            <span>Inside</span>
            <select name="parent_id" defaultValue={e?.parent ?? ""}>
              <option value="">Nothing</option>
              {parents
                .filter((p) => p.id !== e?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
        ) : null}
        {kind === "places" ? (
          <label className="pt-field">
            <span>Kind of place</span>
            <select name="type" defaultValue={e?.type ?? "city"}>
              {PLACE_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        ) : null}
        {kind === "budgets" ? (
          <>
            <label className="pt-field">
              <span>From (rupees)</span>
              <input name="min_rupees" inputMode="numeric" defaultValue={e?.min ?? ""} maxLength={12} />
            </label>
            <label className="pt-field">
              <span>Up to (rupees, empty for no limit)</span>
              <input name="max_rupees" inputMode="numeric" defaultValue={e?.max ?? ""} maxLength={12} />
            </label>
          </>
        ) : null}
      </div>
      {kind === "styles" ? (
        <div className="pt-inline" role="group" aria-label="Offered in">
          {categories.map((c) => (
            <label key={c.id} className="pt-check">
              <input type="checkbox" name="category" value={c.id} defaultChecked={e?.styleCategories?.includes(c.id)} />
              <span>{c.name}</span>
            </label>
          ))}
        </div>
      ) : null}
      <label className="pt-check">
        <input type="checkbox" name={kind === "budgets" ? "confirmed" : "on"} defaultChecked={e ? e.on : kind !== "budgets"} />
        <span>
          <b>{kind === "budgets" ? "Confirmed" : kind === "categories" || kind === "places" ? "Visible" : "Active"}</b>
          {kind === "budgets" ? <small>Unconfirmed bands are hidden on the live website.</small> : null}
        </span>
      </label>
    </>
  );

  return (
    <>
      <PageHead title="Taxonomy and places">
        The lists the website, the application form and search are built from. Renaming a service can stop older applications from matching it.
      </PageHead>
      <Tabs label="List" current={kind} tabs={TABS.map((t) => ({ id: t.id, label: t.label, href: `${localizedPath(locale, "/admin/taxonomy")}?tab=${t.id}` }))} />

      <Card>
        <details className="pt-more">
          <summary>Add a {current.one}</summary>
          <ActionForm action={taxonomyAction} className="pt-form" label={`Add a ${current.one}`} resetOnDone>
            {kind === "words" ? (
              <>
                <input type="hidden" name="kind" value="words" />
                <div className="pt-grid2">
                  <label className="pt-field">
                    <span>Word people type</span>
                    <input name="term" maxLength={60} placeholder="mehndi" />
                  </label>
                  <label className="pt-field">
                    <span>Leads to</span>
                    <select name="target" defaultValue="">
                      <option value="">Choose</option>
                      {targets.map((t) => (
                        <optgroup key={t.type} label={t.label}>
                          {t.items.map((i) => (
                            <option key={i.id} value={`${t.type}|${i.id}`}>
                              {i.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                </div>
              </>
            ) : (
              fields()
            )}
            <div className="pt-row">
              <button type="submit" className="pt-btn">
                Add
              </button>
            </div>
          </ActionForm>
        </details>
      </Card>

      {kind === "words" ? (
        (words.data ?? []).length === 0 ? (
          <Empty>No search words yet.</Empty>
        ) : (
          <ActionForm action={taxonomyAction} label="Search words">
            <input type="hidden" name="kind" value="words" />
            <ul className="pt-rows">
              {(words.data ?? []).map((w) => {
                const key = `${w.entity_type}|${w.entity_id}|${w.term}`;
                return (
                  <li key={key} className="pt-rowitem">
                    <span className="pt-main-text">
                      <b>{w.term}</b>
                      <span>
                        leads to {targetName.get(`${w.entity_type}|${w.entity_id}`) ?? "something removed"} ({w.entity_type})
                      </span>
                    </span>
                    <button type="submit" name="delete" value={key} className="pt-btn pt-btn-danger" data-confirm={`Remove the search word "${w.term}"?`} data-danger="">
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          </ActionForm>
        )
      ) : (
        <>
          <SearchForm q={searchTerm(q.q)} placeholder={`Find a ${current.one}`} hidden={{ tab: kind }} />
          {shown.length === 0 ? <Empty>Nothing here.</Empty> : null}
          <ul className="pt-rows">
            {shown.map((e) => (
              <li key={e.id} className="pt-rowitem">
                <details className="pt-more pt-wide">
                  <summary>
                    <span className="pt-main-text">
                      <b>{e.name}</b>
                      <span>
                        {[e.category ? catName.get(e.category) : null, e.parent ? `in ${parentName.get(e.parent)}` : null, e.type, e.slug].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {e.on ? null : <Chip>{kind === "budgets" ? "Unconfirmed" : "Hidden"}</Chip>}
                  </summary>
                  <ActionForm action={taxonomyAction} className="pt-form" label={`Edit ${e.name}`}>
                    {fields(e)}
                    <div className="pt-row">
                      <button type="submit" className="pt-btn">
                        Save
                      </button>
                      <button
                        type="submit"
                        name="delete"
                        value="1"
                        className="pt-btn pt-btn-danger"
                        data-confirm={`Delete ${e.name}? This cannot be undone.`}
                        data-danger=""
                        data-confirm-label="Delete"
                      >
                        Delete
                      </button>
                    </div>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
