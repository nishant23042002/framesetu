"use client";

import { useEffect, useState, useTransition } from "react";
import { deletePackageAction, savePackageAction } from "@/app/[lang]/(portal)/creator/packages-actions";
import { PackageView } from "@/components/creator/PackageView";
import { formatMoney } from "@/lib/money/format";

/** Mirrors MAX_PACKAGES in packages-actions.ts (a "use server" file can only export functions). */
const MAX_PACKAGES_CLIENT = 12;

export type PackageDraft = {
  id?: string;
  name: string;
  description: string;
  price: string;
  hours: string;
  travel: string;
  inclusions: string;
  active: boolean;
};

const BLANK: PackageDraft = { name: "", description: "", price: "", hours: "", travel: "", inclusions: "", active: true };

type Row = { key: string; saved: PackageDraft | null; draft: PackageDraft; ask?: boolean };

const rupeesIn = (text: string) => {
  const n = Number(text.replace(/[^\d]/g, ""));
  return n > 0 ? n * 100 : null;
};

const view = (d: PackageDraft) => ({
  name: d.name.trim() || "Your package name",
  description: d.description.trim() || null,
  priceMinor: rupeesIn(d.price),
  durationMinutes: Number(d.hours) > 0 ? Number(d.hours) * 60 : null,
  travelFeeMinor: rupeesIn(d.travel),
  inclusions: d.inclusions.split("\n").map((l) => l.trim()).filter(Boolean),
});

/**
 * Packages as a short list; one opens at a time, and the preview beside it shows exactly what a customer will read.
 */
export function PackagesEditor({ initial }: { initial: PackageDraft[] }) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((p, i) => ({ key: `p${i}`, saved: p, draft: p })));
  const [next, setNext] = useState(initial.length);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, start] = useTransition();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const update = (key: string, change: Partial<Row>) => setRows((l) => l.map((r) => (r.key === key ? { ...r, ...change } : r)));
  const set = <K extends keyof PackageDraft>(row: Row, k: K, v: PackageDraft[K]) => {
    setError("");
    update(row.key, { draft: { ...row.draft, [k]: v } });
  };

  function add() {
    const key = `n${next}`;
    setNext((n) => n + 1);
    setRows((l) => [...l, { key, saved: null, draft: BLANK }]);
    setOpen(key);
    setError("");
  }

  /** Closing without saving puts the package back as it was (a new one that was never saved goes away). */
  function close(row: Row) {
    setError("");
    setOpen(null);
    if (!row.saved) setRows((l) => l.filter((r) => r.key !== row.key));
    else update(row.key, { draft: row.saved, ask: false });
  }

  const save = (row: Row) =>
    start(async () => {
      setError("");
      const r = await savePackageAction(row.draft);
      if (!r.ok) return setError(r.error);
      const saved = { ...row.draft, id: r.id };
      update(row.key, { saved, draft: saved, ask: false });
      setOpen(null);
      setToast(saved.active ? "Saved. It is on your page." : "Saved. It is hidden from your page.");
    });

  const remove = (row: Row) =>
    start(async () => {
      if (row.saved?.id) {
        const r = await deletePackageAction(row.saved.id);
        if (!r.ok) return setError(r.error ?? "Could not remove it.");
      }
      setRows((l) => l.filter((x) => x.key !== row.key));
      setOpen(null);
      setToast("Package removed.");
    });

  const previewed = rows.find((r) => r.key === open) ?? rows.find((r) => r.draft.active) ?? rows[0] ?? null;

  return (
    <div className="sk-layout">
      <div className="sk-list">
        {rows.length === 0 ? (
          <section className="sx-card sk-none">
            <b>No packages yet</b>
            <p>A package says what a customer gets and what it costs. Two or three clear ones bring better enquiries.</p>
          </section>
        ) : null}

        {rows.map((row) => {
          const d = row.draft;
          const expanded = open === row.key;
          const price = rupeesIn(d.price);
          return (
            <section key={row.key} className="sx-card sk-row" data-open={expanded ? "" : undefined} data-off={d.active ? undefined : ""}>
              <button type="button" className="sk-head" aria-expanded={expanded} onClick={() => (expanded ? close(row) : (setError(""), setOpen(row.key)))}>
                <span>
                  <b>{d.name.trim() || "New package"}</b>
                  <small>
                    {price ? formatMoney(price) : "Price on request"}
                    {d.hours ? ` · ${d.hours} hours` : ""}
                  </small>
                </span>
                <em data-on={d.active ? "" : undefined}>{d.active ? "Shown" : "Hidden"}</em>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {expanded ? (
                <form
                  className="sk-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(row);
                  }}
                >
                  <label className="sf-field">
                    <span>Package name</span>
                    <input value={d.name} autoFocus={!row.saved} onChange={(e) => set(row, "name", e.target.value)} placeholder="Wedding day, 12 hours" maxLength={120} />
                  </label>
                  <div className="sk-nums">
                    <label className="sf-field">
                      <span>Price (₹)</span>
                      <input inputMode="numeric" value={d.price} onChange={(e) => set(row, "price", e.target.value)} placeholder="45000" />
                      <small>Empty means on request</small>
                    </label>
                    <label className="sf-field">
                      <span>Hours</span>
                      <input inputMode="numeric" value={d.hours} onChange={(e) => set(row, "hours", e.target.value)} placeholder="12" />
                      <small>Optional</small>
                    </label>
                    <label className="sf-field">
                      <span>Travel charge (₹)</span>
                      <input inputMode="numeric" value={d.travel} onChange={(e) => set(row, "travel", e.target.value)} placeholder="2000" />
                      <small>Optional</small>
                    </label>
                  </div>
                  <label className="sf-field">
                    <span>What is included</span>
                    <textarea rows={5} value={d.inclusions} onChange={(e) => set(row, "inclusions", e.target.value)} placeholder={"2 photographers\n500 edited photos\nOnline gallery"} />
                    <small>One thing on each line</small>
                  </label>
                  <label className="sf-field">
                    <span>A few words about it</span>
                    <textarea rows={2} value={d.description} onChange={(e) => set(row, "description", e.target.value)} maxLength={1000} />
                  </label>
                  <label className="sk-switch">
                    <input type="checkbox" role="switch" checked={d.active} onChange={(e) => set(row, "active", e.target.checked)} />
                    <span>Show this package on my page</span>
                  </label>
                  {error ? (
                    <p className="sf-bad" role="alert">
                      {error}
                    </p>
                  ) : null}
                  {row.ask ? (
                    <div className="sk-acts">
                      <p>Remove this package for good?</p>
                      <button type="button" className="sx-btn sk-danger" disabled={busy} onClick={() => remove(row)}>
                        Yes, remove
                      </button>
                      <button type="button" className="sx-btn sx-tint" autoFocus onClick={() => update(row.key, { ask: false })}>
                        Keep it
                      </button>
                    </div>
                  ) : (
                    <div className="sk-acts">
                      <button type="submit" className="sx-btn sx-primary" disabled={busy}>
                        {busy ? "Saving…" : "Save package"}
                      </button>
                      <button type="button" className="sx-btn sx-tint" disabled={busy} onClick={() => close(row)}>
                        Cancel
                      </button>
                      {row.saved ? (
                        <button type="button" className="sk-remove" disabled={busy} onClick={() => update(row.key, { ask: true })}>
                          Remove package
                        </button>
                      ) : null}
                    </div>
                  )}
                </form>
              ) : null}
            </section>
          );
        })}

        {rows.length < MAX_PACKAGES_CLIENT ? (
          <button type="button" className="sx-btn sx-quiet sk-add" onClick={add}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add a package
          </button>
        ) : (
          <p className="sk-limit">You have reached the limit of {MAX_PACKAGES_CLIENT} packages.</p>
        )}
      </div>

      {previewed ? (
        <aside className="sk-preview" aria-label="How customers see it">
          <h2>How customers see it</h2>
          <PackageView pack={view(previewed.draft)} />
          {previewed.draft.active ? null : <p>This one is hidden, so customers do not see it now.</p>}
        </aside>
      ) : null}

      <div className="mp-toast-spot" role="status">
        {toast ? (
          <div className="mp-toast" key={toast}>
            <span>{toast}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
