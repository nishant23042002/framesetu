import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { groupAreas, headline } from "@/config/creator-studio";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { applicationSchema } from "@/lib/creators/application";
import { mapApplication } from "@/lib/creators/map-application";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { parseAmount, rupees, yearsSince } from "@/lib/studio-parse";
import { decideApplicationAction } from "../actions";
import "@/styles/studio.css";

export const metadata: Metadata = {
  title: "Creator application",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  note: "Write a short note for the creator first.",
  closed: "This application has already been decided.",
  payload: "The saved answers could not be read. Ask the creator to send it again.",
  exists: "This person already has a creator profile.",
  create: "The profile could not be created. Try again.",
  decision: "Choose what to do with this application.",
};

export default function ApplicationPage({ params, searchParams }: PageProps<"/[lang]/admin/applications/[id]">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Detail({ params, searchParams }: { params: PageProps<"/[lang]/admin/applications/[id]">["params"]; searchParams: PageProps<"/[lang]/admin/applications/[id]">["searchParams"] }) {
  const locale = await getLocale();
  const { id } = await params;
  await requireRole("admin", localizedPath(locale, `/admin/applications/${id}`), locale);
  const q = await searchParams;
  const error = Array.isArray(q.error) ? q.error[0] : q.error;

  const db = createAdminSupabase();
  const { data: app } = await db.from("creator_applications").select("*").eq("id", id).maybeSingle();
  if (!app) notFound();

  const parsed = applicationSchema.safeParse(app.payload);
  const input = parsed.success ? parsed.data : null;
  const open = app.status === "submitted" || app.status === "changes_requested";

  let mapping: ReturnType<typeof mapApplication> | null = null;
  if (input) {
    const [{ data: categories }, { data: services }, { data: locations }] = await Promise.all([
      db.from("categories").select("id, slug"),
      db.from("services").select("id, category_id, slug, name"),
      db.from("locations").select("id, slug"),
    ]);
    mapping = mapApplication(
      input,
      { categories: categories ?? [], services: (services ?? []).map((s) => ({ ...s, name: s.name as Record<string, string> })), locations: locations ?? [] },
      new Date().getFullYear(),
    );
  }
  const p = input?.profile;
  const years = p ? yearsSince(p.since, new Date().getFullYear()) : null;

  return (
    <>
      <Link href={localizedPath(locale, "/admin/applications")} className="cs-link">All applications</Link>
      <header>
        <p className="type-eyebrow">{app.status.replace("_", " ")}</p>
        <h1 className="type-h2">{app.business_name}</h1>
        <p className="cs-join-lead">{app.contact_name} · {app.contact_phone}{app.contact_email ? ` · ${app.contact_email}` : ""}</p>
      </header>

      {p ? (
        <section className="cs-panel">
          <h2>The application</h2>
          <dl className="pv-facts cs-review">
            <dt>Does</dt><dd>{headline(p.crafts)}</dd>
            <dt>Based in</dt><dd>{p.bases.join(" and ")}</dd>
            <dt>Works in</dt><dd className="pv-areas">{groupAreas(p.areas).map((l) => <span key={l}>{l}</span>)}</dd>
            <dt>Services</dt><dd>{input!.services.join(", ")}</dd>
            {input!.styles.length ? (<><dt>Style</dt><dd>{input!.styles.join(", ")}</dd></>) : null}
            <dt>Price</dt><dd>{p.quoteOnly ? "A quote for each job" : `From ${rupees(parseAmount(p.price))} ${p.unit}`}</dd>
            {p.since ? (<><dt>Since</dt><dd>{p.since}{years !== null ? ` (${years} years)` : ""}</dd></>) : null}
            {p.team ? (<><dt>Team</dt><dd>{p.team}</dd></>) : null}
            {p.speciality ? (<><dt>Speciality</dt><dd>{p.speciality}</dd></>) : null}
            {p.gear.cameras.length + p.gear.lenses.length + p.gear.lights.length ? (<><dt>Gear</dt><dd>{[...p.gear.cameras, ...p.gear.lenses, ...p.gear.lights].join(", ")}</dd></>) : null}
            {p.teaches ? (<><dt>Teaches</dt><dd>{p.teachNote || "Yes"}</dd></>) : null}
            {p.about.en ? (<><dt>About</dt><dd>{p.about.en}</dd></>) : null}
            {p.about.mr ? (<><dt>About (मराठी)</dt><dd lang="mr">{p.about.mr}</dd></>) : null}
            {p.instagram ? (<><dt>Instagram</dt><dd>@{p.instagram}</dd></>) : null}
            {input!.workLinks.length ? (<><dt>Work links</dt><dd className="pv-areas">{input!.workLinks.map((l) => <a key={l} href={l} target="_blank" rel="noreferrer">{l}</a>)}</dd></>) : null}
            {input!.note ? (<><dt>Note</dt><dd>{input!.note}</dd></>) : null}
          </dl>
          {mapping && (mapping.unmappedServices.length > 0 || mapping.unmappedAreas.length > 0) ? (
            <p className="cs-warn" role="note">
              Not in our lists yet, so not added to the profile automatically:{" "}
              {[...mapping.unmappedServices, ...mapping.unmappedAreas].join(", ")}. Add them to the taxonomy, or ask the creator to choose from what we have.
            </p>
          ) : null}
        </section>
      ) : (
        <p className="cs-warn" role="alert">The saved answers could not be read.</p>
      )}

      {app.decision_note ? <blockquote className="cs-quote">{app.decision_note}</blockquote> : null}

      {open ? (
        <section className="cs-panel">
          <h2>Your decision</h2>
          {error ? <p className="cs-error" role="alert">{ERRORS[error] ?? "Something went wrong."}</p> : null}
          <form action={decideApplicationAction} className="cs-decide">
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="lang" value={locale} />
            <label className="cs-f">
              <span>Note to the creator (needed to ask for changes or decline)</span>
              <textarea name="note" rows={3} maxLength={1000} />
            </label>
            <label className="cs-f">
              <span>Type of profile, if you approve</span>
              <select name="type" defaultValue="individual">
                <option value="individual">Individual</option>
                <option value="studio">Studio</option>
                <option value="salon_parlour">Salon or parlour</option>
              </select>
            </label>
            <div className="cs-row">
              <button type="submit" name="decision" value="approve" className="cs-go">Approve and create the draft profile</button>
              <button type="submit" name="decision" value="changes" className="cs-go cs-go-ghost">Ask for changes</button>
              <button type="submit" name="decision" value="decline" className="cs-del">Decline</button>
            </div>
            <p className="cs-note">Approving creates a draft profile only. It goes on the website after the creator adds their portfolio and you approve the page. A fresh sign-in code is needed to decide.</p>
          </form>
        </section>
      ) : null}
    </>
  );
}
