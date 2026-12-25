import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Chip, PageHead, StatusChip } from "@/components/admin/ui";
import { ApplicationSummary } from "@/components/creator/ApplicationSummary";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { isUuid } from "@/lib/admin/guard";
import { APPLICATION_STATUS, TYPE_LABEL } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { applicationSchema } from "@/lib/creators/application";
import { mapApplication } from "@/lib/creators/map-application";
import { APPLICATION_STEPS, VERIFICATION_CHECKS, readChecks, readFeedback, stepLabel } from "@/lib/creators/review";
import { applicationRef, istDateTime } from "@/lib/dates";
import { currentSmsProvider } from "@/lib/otp/channels";
import { createAdminSupabase } from "@/lib/supabase/admin";
import {
  approveApplicationAction,
  declineApplicationAction,
  deleteApplicationAction,
  requestChangesAction,
  saveChecksAction,
} from "../actions";
import "@/styles/studio.css";

export const metadata: Metadata = {
  title: "Creator application",
  robots: { index: false, follow: false },
};

export default function ApplicationPage({ params }: PageProps<"/[lang]/admin/applications/[id]">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/[lang]/admin/applications/[id]">["params"] }) {
  const locale = await getLocale();
  const { id } = await params;
  await requireRole("admin", localizedPath(locale, `/admin/applications/${id}`), locale);
  if (!isUuid(id)) notFound();

  const db = createAdminSupabase();
  const { data: app } = await db.from("creator_applications").select("*").eq("id", id).maybeSingle();
  if (!app) notFound();

  const parsed = applicationSchema.safeParse(app.payload);
  const input = parsed.success ? parsed.data : null;
  const open = app.status === "submitted" || app.status === "changes_requested";
  const checks = readChecks(app.verification_checks);
  const feedback = readFeedback(app.section_feedback);
  const unticked = VERIFICATION_CHECKS.filter((c) => !checks[c.id]?.ok).length;

  const [{ data: profile }, { data: creator }, { data: categories }, { data: services }, { data: locations }] = await Promise.all([
    db.from("profiles").select("phone_e164, phone_verified_at, email, email_verified_at").eq("id", app.user_id).maybeSingle(),
    db.from("creators").select("id, status").eq("user_id", app.user_id).maybeSingle(),
    db.from("categories").select("id, slug, name").order("sort"),
    db.from("services").select("id, category_id, slug, name").eq("active", true).order("sort"),
    db.from("locations").select("id, slug, name, type").eq("visible", true).order("sort"),
  ]);
  const checkerIds = [...new Set(Object.values(checks).map((c) => c.by).filter(Boolean))];
  const { data: checkers } = checkerIds.length ? await db.from("profiles").select("id, full_name").in("id", checkerIds) : { data: [] };
  const checkerName = new Map((checkers ?? []).map((c) => [c.id, c.full_name ?? "the team"]));

  const en = (name: unknown) => (name as { en?: string } | null)?.en ?? "";
  const mapping = input
    ? mapApplication(
        input,
        {
          categories: categories ?? [],
          services: (services ?? []).map((s) => ({ ...s, name: s.name as Record<string, string> })),
          locations: locations ?? [],
        },
        new Date().getFullYear(),
      )
    : null;
  const chosenCategories = new Set(mapping?.categoryIds ?? []);
  const unmapped = mapping ? [...mapping.unmappedServices, ...mapping.unmappedAreas] : [];
  const phoneProven = Boolean(profile?.phone_verified_at && profile.phone_e164 === app.contact_phone);
  const smsOff = currentSmsProvider() === "none";

  return (
    <>
      <Link className="pt-link" href={localizedPath(locale, "/admin/applications")}>
        All applications
      </Link>
      <PageHead
        eyebrow={`Application ${applicationRef(app.id)}`}
        title={app.business_name}
        actions={<StatusChip map={APPLICATION_STATUS} status={app.status} />}
      >
        {app.contact_name} · {app.contact_phone}
        {app.contact_email ? ` · ${app.contact_email}` : ""}
      </PageHead>
      <div className="pt-row">
        <Chip>Sent {istDateTime(app.submitted_at)}</Chip>
        {app.revision_count > 1 ? <Chip tone="info">Sent {app.revision_count} times</Chip> : null}
        <Chip tone={profile?.email_verified_at ? "ok" : "warn"}>{profile?.email_verified_at ? "Email verified" : "Email not verified"}</Chip>
        <Chip tone={phoneProven ? "ok" : "warn"}>{phoneProven ? "Mobile verified by code" : "Mobile not verified by code"}</Chip>
      </div>

      {input ? <ApplicationSummary input={input} title="The application" open /> : <p className="pt-err" role="alert">The saved answers could not be read.</p>}

      {app.decision_note || Object.keys(feedback).length > 0 ? (
        <Card title={app.status === "declined" ? "Why it was declined" : "What the team asked for"}>
          {app.decision_note ? <p>{app.decision_note}</p> : null}
          {Object.keys(feedback).length > 0 ? (
            <dl className="pt-facts">
              {Object.entries(feedback).map(([step, text]) => (
                <div key={step}>
                  <dt>{stepLabel(step)}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Card>
      ) : null}

      <Card title="Authenticity checklist" lead="Tick what you have checked yourself. The applicant can see which are ticked.">
        <ActionForm action={saveChecksAction} className="pt-form" label="Authenticity checklist">
          <input type="hidden" name="id" value={app.id} />
          <div>
            {VERIFICATION_CHECKS.map((c) => {
              const result = checks[c.id];
              return (
                <label key={c.id} className="pt-check">
                  <input type="checkbox" name="check" value={c.id} defaultChecked={result?.ok ?? false} disabled={!open} />
                  <span>
                    <b>{c.label}</b>
                    <small>
                      {result?.ok ? `Checked by ${checkerName.get(result.by) ?? "the team"}, ${istDateTime(result.at)}` : c.hint}
                    </small>
                  </span>
                </label>
              );
            })}
          </div>
          {open ? (
            <div className="pt-row">
              <button type="submit" className="pt-btn pt-btn-quiet">
                Save checklist
              </button>
            </div>
          ) : null}
        </ActionForm>
      </Card>

      {creator ? (
        <Card title="Creator profile">
          <p className="pt-muted">A profile exists for this person.</p>
          <Link className="pt-link" href={localizedPath(locale, `/admin/creators/${creator.id}`)}>
            Open the creator
          </Link>
        </Card>
      ) : null}

      {open && input ? (
        <Card title="Your decision">
          <ActionForm action={approveApplicationAction} className="pt-form" label="Verify and approve">
            <input type="hidden" name="id" value={app.id} />
            <h3>Verify and approve</h3>
            <p className="pt-muted">Correct anything first. Approving makes a draft profile; it goes on the website only after the creator adds photos and you approve the page.</p>
            <div className="pt-grid2">
              <label className="pt-field">
                <span>Business name</span>
                <input name="business_name" defaultValue={app.business_name} maxLength={120} required />
              </label>
              <label className="pt-field">
                <span>Type of profile</span>
                <select name="type" defaultValue={input.type ?? "individual"}>
                  {Object.entries(TYPE_LABEL).map(([value, text]) => (
                    <option key={value} value={value}>
                      {text}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="pt-field">
              <span>One-line speciality</span>
              <input name="tagline" defaultValue={mapping?.creator.tagline ?? ""} maxLength={160} />
            </label>
            <label className="pt-field">
              <span>About</span>
              <textarea name="about" rows={3} maxLength={4000} defaultValue={mapping?.creator.about ?? ""} />
            </label>
            {unmapped.length ? (
              <p className="pt-warnline" role="note">
                Not in our lists, so not ticked: {unmapped.join(", ")}. Tick the closest below, or add it under Taxonomy and places.
              </p>
            ) : null}
            <div className="pt-field" role="group" aria-label="Categories">
              <span>Categories</span>
              <div className="pt-picks">
                {(categories ?? []).map((c) => (
                  <label key={c.id} className="pt-check">
                    <input type="checkbox" name="category" value={c.id} defaultChecked={chosenCategories.has(c.id)} />
                    <span>{en(c.name)}</span>
                  </label>
                ))}
              </div>
            </div>
            <details className="pt-more">
              <summary>Services ({mapping?.serviceIds.length ?? 0} ticked)</summary>
              <div className="pt-picks">
                {(services ?? [])
                  .filter((s) => chosenCategories.has(s.category_id) || mapping?.serviceIds.includes(s.id))
                  .map((s) => (
                    <label key={s.id} className="pt-check">
                      <input type="checkbox" name="service" value={s.id} defaultChecked={mapping?.serviceIds.includes(s.id)} />
                      <span>{en(s.name)}</span>
                    </label>
                  ))}
              </div>
            </details>
            <details className="pt-more">
              <summary>Places ({mapping?.areaIds.length ?? 0} ticked)</summary>
              <div className="pt-picks">
                {(locations ?? []).map((l) => (
                  <label key={l.id} className="pt-check">
                    <input type="checkbox" name="area" value={l.id} defaultChecked={mapping?.areaIds.includes(l.id)} />
                    <span>{en(l.name)}</span>
                  </label>
                ))}
              </div>
            </details>
            {!phoneProven ? (
              <label className="pt-check">
                <input type="checkbox" name="phone_confirmed" />
                <span>
                  <b>I called {app.contact_phone} and it belongs to them</b>
                  <small>
                    {smsOff
                      ? "Text messages are off, so this is how their mobile gets confirmed. Your name is recorded."
                      : "Optional. Your name is recorded."}
                  </small>
                </span>
              </label>
            ) : null}
            <div className="pt-row">
              <button
                type="submit"
                className="pt-btn"
                data-confirm={unticked ? `${unticked} of ${VERIFICATION_CHECKS.length} checks are not ticked. Approve anyway?` : undefined}
                data-confirm-label="Approve"
              >
                Approve and create the draft profile
              </button>
            </div>
          </ActionForm>

          <details className="pt-more">
            <summary>Suggest improvements and send it back</summary>
            <ActionForm action={requestChangesAction} className="pt-form" label="Send back with improvements">
              <input type="hidden" name="id" value={app.id} />
              <label className="pt-field">
                <span>Overall note to the creator</span>
                <textarea name="note" rows={3} maxLength={1000} />
              </label>
              <p className="pt-muted">Add a comment to each step that needs fixing. The creator sees it at the top of that step.</p>
              <div className="pt-grid2">
                {APPLICATION_STEPS.map((step) => (
                  <label key={step.id} className="pt-field">
                    <span>{step.label}</span>
                    <textarea name={`feedback_${step.id}`} rows={2} maxLength={500} defaultValue={feedback[step.id] ?? ""} />
                  </label>
                ))}
              </div>
              <div className="pt-row">
                <button type="submit" className="pt-btn pt-btn-quiet">
                  Send back for changes
                </button>
              </div>
            </ActionForm>
          </details>

          <details className="pt-more">
            <summary>Decline the application</summary>
            <ActionForm action={declineApplicationAction} className="pt-form" label="Decline">
              <input type="hidden" name="id" value={app.id} />
              <label className="pt-field">
                <span>Reason (the creator reads this)</span>
                <textarea name="note" rows={3} maxLength={1000} required />
              </label>
              <div className="pt-row">
                <button type="submit" className="pt-btn pt-btn-danger" data-confirm="The creator will be told the application was declined." data-danger="">
                  Decline
                </button>
              </div>
            </ActionForm>
          </details>
        </Card>
      ) : null}

      <Card title="Delete" lead="Only for spam, duplicates and test entries. It removes the application for good and writes a line in the log.">
        <ActionForm action={deleteApplicationAction} className="pt-form" label="Delete application">
          <input type="hidden" name="id" value={app.id} />
          <label className="pt-field">
            <span>Why</span>
            <input name="reason" maxLength={300} required />
          </label>
          <div className="pt-row">
            <button
              type="submit"
              className="pt-btn pt-btn-danger"
              data-confirm={`Delete the application from ${app.business_name}? This cannot be undone.`}
              data-danger=""
              data-confirm-label="Delete"
            >
              Delete application
            </button>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
