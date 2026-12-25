import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { CreatorDecision } from "@/components/admin/CreatorDecision";
import { Readiness } from "@/components/admin/Readiness";
import { Card, Chip, PageHead, StatusChip } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { creatorFacts, minPortfolioItems, publicImage } from "@/lib/admin/creator-facts";
import { isUuid } from "@/lib/admin/guard";
import { CREATOR_STATUS, TYPE_LABEL } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { istDate, istDateTime } from "@/lib/dates";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { confirmPhoneAction, deleteCreatorAction, saveCreatorAction, verificationAction } from "../actions";

export const metadata: Metadata = { title: "Creator", robots: { index: false, follow: false } };

const LANGUAGES = [
  ["mr", "Marathi"],
  ["hi", "Hindi"],
  ["en", "English"],
  ["kok", "Konkani"],
  ["gu", "Gujarati"],
];
const KINDS = [
  ["id", "Government ID seen"],
  ["portfolio_ownership", "The work is theirs"],
  ["reverse_image", "Reverse image search"],
  ["business_presence", "Business exists where they say"],
  ["reference", "A customer or reference confirmed"],
];

export default function CreatorPage({ params }: PageProps<"/[lang]/admin/creators/[id]">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/[lang]/admin/creators/[id]">["params"] }) {
  const locale = await getLocale();
  const { id } = await params;
  await requireRole("admin", localizedPath(locale, `/admin/creators/${id}`), locale);
  if (!isUuid(id)) notFound();
  const db = createAdminSupabase();
  const { data: c } = await db.from("creators").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();

  const [facts, minPhotos, cats, svcs, areas, categories, services, locations, requests, application] = await Promise.all([
    creatorFacts([c]),
    minPortfolioItems(),
    db.from("creator_categories").select("category_id").eq("creator_id", id),
    db.from("creator_services").select("service_id").eq("creator_id", id),
    db.from("creator_areas").select("location_id, is_primary").eq("creator_id", id),
    db.from("categories").select("id, name").order("sort"),
    db.from("services").select("id, category_id, name").order("sort"),
    db.from("locations").select("id, name").order("sort"),
    db.from("verification_requests").select("id, status, decided_at, decided_by, verification_checks(kind, method, private_notes)").eq("creator_id", id).order("requested_at", { ascending: false }).limit(10),
    db.from("creator_applications").select("id").eq("user_id", c.user_id).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const f = facts.get(c.id);
  const en = (n: unknown) => (n as { en?: string } | null)?.en ?? "";
  const myCats = new Set((cats.data ?? []).map((r) => r.category_id));
  const mySvcs = new Set((svcs.data ?? []).map((r) => r.service_id));
  const myAreas = new Set((areas.data ?? []).map((r) => r.location_id));
  const primary = areas.data?.find((a) => a.is_primary)?.location_id ?? "";
  const live = c.status === "approved" && !c.paused_at && (c.is_demo || Boolean(f?.paidUntil));
  const priv = (c.private_details ?? {}) as { owner?: string; phones?: { number: string }[]; pendingServices?: string[]; pendingAreas?: string[] };
  const theirPhone = priv.phones?.find((p) => p.number)?.number ?? "";
  const pending = [...(priv.pendingServices ?? []), ...(priv.pendingAreas ?? [])];

  return (
    <>
      <Link className="pt-link" href={localizedPath(locale, "/admin/creators")}>
        All creators
      </Link>
      <PageHead eyebrow={TYPE_LABEL[c.type] ?? "Creator"} title={c.business_name} actions={<StatusChip map={CREATOR_STATUS} status={c.status} />}>
        /{c.slug}
        {priv.owner ? ` · ${priv.owner}` : ""}
        {theirPhone ? ` · ${theirPhone}` : ""}
      </PageHead>
      <div className="pt-row">
        {c.verification_level === "verified" ? <Chip tone="ok">Verified until {istDate(c.verified_until)}</Chip> : <Chip>Listed, not verified</Chip>}
        {c.is_demo ? <Chip tone="info">Demo</Chip> : null}
        {c.paused_at ? <Chip>Hidden by the creator</Chip> : null}
      </div>
      <Readiness facts={f} minPhotos={minPhotos} rightsDeclared={Boolean(c.rights_declared_at)} phoneConfirmed={Boolean(c.phone_confirmed_at)} isDemo={c.is_demo} />
      <div className="pt-row">
        {live ? (
          <a className="pt-link" href={localizedPath(locale, `/creators/${f?.areaSlug ?? "raigad"}/${c.slug}`)}>
            Open the public page
          </a>
        ) : null}
        <Link className="pt-link" href={localizedPath(locale, `/admin/subscriptions?q=${encodeURIComponent(c.business_name)}`)}>
          Payments
        </Link>
        {application.data ? (
          <Link className="pt-link" href={localizedPath(locale, `/admin/applications/${application.data.id}`)}>
            Their application
          </Link>
        ) : null}
      </div>

      <Card title="On the website">
        {c.status_reason ? <p className="pt-muted">Reason given: {c.status_reason}</p> : null}
        <CreatorDecision id={c.id} status={c.status} name={c.business_name} />
        {f && f.thumbs.length > 0 ? (
          <ul className="pt-strip" aria-label="Approved photos">
            {f.thumbs.map((t) => (
              <li key={t}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicImage(t)} alt="" loading="lazy" />
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Card title="Details" lead="Changes show on their page straight away. The creator sees them in their Studio.">
        {pending.length ? <p className="pt-warnline">They typed these, which are not in our lists yet: {pending.join(", ")}.</p> : null}
        <ActionForm action={saveCreatorAction} className="pt-form" label="Creator details">
          <input type="hidden" name="id" value={c.id} />
          <div className="pt-grid2">
            <label className="pt-field">
              <span>Business name</span>
              <input name="business_name" defaultValue={c.business_name} maxLength={120} required />
            </label>
            <label className="pt-field">
              <span>Page address</span>
              <input name="slug" defaultValue={c.slug} maxLength={80} required />
              <small>Changing it breaks old links to the page.</small>
            </label>
            <label className="pt-field">
              <span>Type</span>
              <select name="type" defaultValue={c.type}>
                {Object.entries(TYPE_LABEL).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label className="pt-field">
              <span>Years of experience</span>
              <input name="experience_years" inputMode="numeric" defaultValue={c.experience_years ?? ""} maxLength={3} />
            </label>
            <label className="pt-field">
              <span>One-line speciality</span>
              <input name="tagline" defaultValue={c.tagline ?? ""} maxLength={160} />
            </label>
            <label className="pt-field">
              <span>Contact email (private)</span>
              <input name="contact_email" type="email" defaultValue={c.contact_email ?? ""} maxLength={254} />
            </label>
          </div>
          <label className="pt-field">
            <span>About</span>
            <textarea name="about" rows={4} maxLength={4000} defaultValue={c.about ?? ""} />
          </label>
          <div className="pt-field" role="group" aria-label="Languages">
            <span>Languages</span>
            <div className="pt-inline">
              {LANGUAGES.map(([code, label]) => (
                <label key={code} className="pt-check">
                  <input type="checkbox" name="language" value={code} defaultChecked={c.languages.includes(code!)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="pt-field" role="group" aria-label="Categories">
            <span>Categories</span>
            <div className="pt-picks">
              {(categories.data ?? []).map((x) => (
                <label key={x.id} className="pt-check">
                  <input type="checkbox" name="category" value={x.id} defaultChecked={myCats.has(x.id)} />
                  <span>{en(x.name)}</span>
                </label>
              ))}
            </div>
          </div>
          <details className="pt-more">
            <summary>Services ({mySvcs.size})</summary>
            <div className="pt-picks">
              {(services.data ?? [])
                .filter((x) => myCats.has(x.category_id) || mySvcs.has(x.id))
                .map((x) => (
                  <label key={x.id} className="pt-check">
                    <input type="checkbox" name="service" value={x.id} defaultChecked={mySvcs.has(x.id)} />
                    <span>{en(x.name)}</span>
                  </label>
                ))}
            </div>
          </details>
          <details className="pt-more">
            <summary>Places ({myAreas.size})</summary>
            <div className="pt-picks">
              {(locations.data ?? []).map((x) => (
                <label key={x.id} className="pt-check">
                  <input type="checkbox" name="area" value={x.id} defaultChecked={myAreas.has(x.id)} />
                  <span>{en(x.name)}</span>
                </label>
              ))}
            </div>
            <label className="pt-field">
              <span>Main place (decides the page address)</span>
              <select name="primary_area" defaultValue={primary}>
                {(locations.data ?? []).map((x) => (
                  <option key={x.id} value={x.id}>
                    {en(x.name)}
                  </option>
                ))}
              </select>
            </label>
          </details>
          <div className="pt-row">
            <button type="submit" className="pt-btn">
              Save details
            </button>
          </div>
        </ActionForm>
      </Card>

      <Card title="Verified badge" lead="Listed means we approved the page. Verified means someone checked who they are and that the work is theirs.">
        <ActionForm action={verificationAction} className="pt-form" label="Verification">
          <input type="hidden" name="id" value={c.id} />
          <div className="pt-field" role="group" aria-label="What was checked">
            <span>What you checked</span>
            <div>
              {KINDS.map(([value, label]) => (
                <label key={value} className="pt-check">
                  <input type="checkbox" name="kind" value={value} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <label className="pt-field">
            <span>How you checked</span>
            <input name="method" maxLength={200} placeholder="Video call and documents seen" />
          </label>
          <label className="pt-field">
            <span>Private notes (never shown to anyone else)</span>
            <textarea name="notes" rows={2} maxLength={2000} />
          </label>
          <div className="pt-row">
            <button type="submit" className="pt-btn">
              Mark as verified
            </button>
            {c.verification_level === "verified" ? (
              <button type="submit" name="revoke" value="1" className="pt-btn pt-btn-danger" data-confirm="Remove the Verified badge?" data-danger="">
                Remove the badge
              </button>
            ) : null}
          </div>
        </ActionForm>
        {(requests.data ?? []).length ? (
          <details className="pt-more">
            <summary>Past checks</summary>
            <dl className="pt-facts">
              {(requests.data ?? []).map((r) => (
                <div key={r.id}>
                  <dt>{istDateTime(r.decided_at)}</dt>
                  <dd>
                    {r.status === "revoked" ? "Badge removed" : "Verified"}
                    {r.verification_checks.length ? `\n${r.verification_checks.map((k) => k.kind.replaceAll("_", " ")).join(", ")}. ${r.verification_checks[0]?.method ?? ""}` : ""}
                    {r.verification_checks.find((k) => k.private_notes)?.private_notes ? `\n${r.verification_checks.find((k) => k.private_notes)!.private_notes}` : ""}
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        ) : null}
      </Card>

      <Card
        title="Mobile number confirmed by hand"
        lead="Only needed while text messages are off. Call the number first. Your name and the time are recorded."
      >
        {c.phone_confirmed_at ? (
          <p>
            {c.confirmed_phone_e164}, confirmed {istDateTime(c.phone_confirmed_at)}
          </p>
        ) : null}
        <ActionForm action={confirmPhoneAction} className="pt-form" label="Confirm mobile number">
          <input type="hidden" name="id" value={c.id} />
          <label className="pt-field">
            <span>Mobile number</span>
            <input name="phone" inputMode="numeric" defaultValue={theirPhone} maxLength={20} />
          </label>
          <div className="pt-row">
            <button type="submit" className="pt-btn pt-btn-quiet">
              I called it, mark as confirmed
            </button>
            {c.phone_confirmed_at ? (
              <button type="submit" name="clear" value="1" className="pt-btn pt-btn-danger">
                Remove the confirmation
              </button>
            ) : null}
          </div>
        </ActionForm>
      </Card>

      <Card title="Delete" lead="Removes the profile, its photos and packages for good. The account stays. A creator with payments on record cannot be deleted: suspend the page instead.">
        <ActionForm action={deleteCreatorAction} className="pt-form" label="Delete creator">
          <input type="hidden" name="id" value={c.id} />
          <label className="pt-field">
            <span>Why</span>
            <input name="reason" maxLength={300} required />
          </label>
          <div className="pt-row">
            <button
              type="submit"
              className="pt-btn pt-btn-danger"
              data-confirm={`Delete ${c.business_name} and all its photos? This cannot be undone.`}
              data-danger=""
              data-confirm-label="Delete"
            >
              Delete creator
            </button>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
