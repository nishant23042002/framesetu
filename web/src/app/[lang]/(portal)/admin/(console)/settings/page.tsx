import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Chip, PageHead } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { EDITABLE_SETTINGS, type EditableSetting } from "@/lib/admin/settings";
import { requireRole } from "@/lib/auth/guards";
import { istDate } from "@/lib/dates";
import { createServerSupabase } from "@/lib/supabase/server";
import { addConsentTextAction, saveSettingAction } from "./actions";

export const metadata: Metadata = { title: "Settings", robots: { index: false, follow: false } };

const KINDS: Record<string, string> = { creator_rights: "Creator rights declaration", enquiry_sharing: "Sharing an enquiry", whatsapp_contact: "WhatsApp contact" };

export default function SettingsPage() {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </div>
  );
}

async function Body() {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/settings"), locale);
  const db = await createServerSupabase();
  const [{ data: rows }, { data: texts }] = await Promise.all([
    db.from("app_settings").select("key, value, description, updated_at").order("key"),
    db.from("consent_texts").select("kind, version, text, effective_from").order("effective_from", { ascending: false }),
  ]);
  const byKey = new Map((rows ?? []).map((r) => [r.key, r]));
  const editable = new Set(EDITABLE_SETTINGS.map((s) => s.key));
  const shown = (v: unknown) => (Array.isArray(v) ? v.join(", ") : String(v));

  const form = (s: EditableSetting) => {
    const row = byKey.get(s.key);
    if (!row) return null;
    return (
      <ActionForm key={s.key} action={saveSettingAction} className="pt-form pt-setting" label={s.label}>
        <input type="hidden" name="key" value={s.key} />
        {s.kind === "flag" ? (
          <label className="pt-check">
            <input type="checkbox" name="value" defaultChecked={row.value === true} />
            <span>
              <b>{s.label}</b>
              <small>{s.hint}</small>
            </span>
          </label>
        ) : (
          <label className="pt-field">
            <span>{s.label}</span>
            <input name="value" inputMode={s.kind === "number" ? "numeric" : "text"} defaultValue={shown(row.value)} maxLength={100} />
            {s.hint ? <small>{s.hint}</small> : null}
          </label>
        )}
        <div className="pt-row">
          <button type="submit" className="pt-btn pt-btn-quiet">
            Save
          </button>
        </div>
      </ActionForm>
    );
  };

  return (
    <>
      <PageHead title="Settings">Changing a setting needs a fresh sign-in code and is written to the log.</PageHead>
      <Card title="In use now">{EDITABLE_SETTINGS.filter((s) => !s.later).map(form)}</Card>
      <Card title="For enquiries" lead="Saved now, used when enquiries launch.">
        {EDITABLE_SETTINGS.filter((s) => s.later).map(form)}
      </Card>
      <Card title="Fixed" lead="These are set in the code or by the database owner, so they cannot be changed here.">
        <dl className="pt-facts">
          {(rows ?? [])
            .filter((r) => !editable.has(r.key))
            .map((r) => (
              <div key={r.key}>
                <dt>{r.key}</dt>
                <dd>
                  <Chip>{shown(r.value)}</Chip> <span className="pt-muted">{r.description}</span>
                </dd>
              </div>
            ))}
        </dl>
      </Card>
      <Card
        title="Wording people agree to"
        lead="Versions are kept for the record. The forms on the website still show their own built-in wording: adding a version here does not change what people see."
      >
        {(texts ?? []).length === 0 ? <p className="pt-muted">No versions yet.</p> : null}
        <dl className="pt-facts">
          {(texts ?? []).map((t) => (
            <div key={`${t.kind}-${t.version}`}>
              <dt>
                {KINDS[t.kind] ?? t.kind}
                <br />
                {t.version}, from {istDate(t.effective_from)}
              </dt>
              <dd>{(t.text as { en?: string }).en}</dd>
            </div>
          ))}
        </dl>
        <details className="pt-more">
          <summary>Add a version</summary>
          <ActionForm action={addConsentTextAction} className="pt-form" label="Add a wording version" resetOnDone>
            <div className="pt-grid2">
              <label className="pt-field">
                <span>Wording</span>
                <select name="consent_kind" defaultValue="creator_rights">
                  {Object.entries(KINDS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="pt-field">
                <span>Version name</span>
                <input name="version" maxLength={40} placeholder="creator-rights-v2" />
              </label>
            </div>
            <label className="pt-field">
              <span>English</span>
              <textarea name="text_en" rows={4} maxLength={4000} />
            </label>
            <label className="pt-field">
              <span>Marathi (optional)</span>
              <textarea name="text_mr" rows={4} maxLength={4000} lang="mr" />
            </label>
            <div className="pt-row">
              <button type="submit" className="pt-btn">
                Add version
              </button>
            </div>
          </ActionForm>
        </details>
      </Card>
    </>
  );
}
