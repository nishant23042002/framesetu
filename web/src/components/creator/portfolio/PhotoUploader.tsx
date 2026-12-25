"use client";

import { useEffect, useRef, useState } from "react";
import { finishPhotoUploadAction, startPhotoUploadAction } from "@/app/[lang]/(portal)/creator/actions";
import { createBrowserSupabase } from "@/lib/supabase/browser";

type Waiting = { key: string; file: File; preview: string; alt: string; error: string };

/**
 * Choose or drop several photos, describe each one, then upload them one after another. Each goes straight to
 * storage; the server then checks it, makes the website copies and queues it for the team.
 */
export function PhotoUploader({ onUploaded }: { onUploaded: (count: number) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [list, setList] = useState<Waiting[]>([]);
  const [over, setOver] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const busy = done !== null;
  const count = useRef(0);

  // The previews are addresses held by the browser; let them go when the screen closes.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const held = previews.current;
    return () => held.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function add(files: FileList | null) {
    if (!files?.length) return;
    const more = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        count.current += 1;
        return { key: `w${count.current}`, file, preview, alt: "", error: "" };
      });
    setList((l) => [...l, ...more].slice(0, 20));
    // So choosing the same file again still counts as a change.
    if (input.current) input.current.value = "";
  }

  const patch = (key: string, change: Partial<Waiting>) => setList((l) => l.map((w) => (w.key === key ? { ...w, ...change } : w)));
  const drop = (key: string) => setList((l) => l.filter((w) => w.key !== key));

  async function one(w: Waiting): Promise<string> {
    try {
      const start = await startPhotoUploadAction({ type: w.file.type, size: w.file.size });
      if (!start.ok) return start.error;
      const { error } = await createBrowserSupabase()
        .storage.from("portfolio-originals")
        .uploadToSignedUrl(start.path, start.token, w.file, { contentType: w.file.type });
      if (error) return "The upload did not finish. Please try again.";
      const finish = await finishPhotoUploadAction({ path: start.path, alt: w.alt });
      return finish.ok ? "" : finish.error;
    } catch {
      return "The upload did not finish. Check your connection and try again.";
    }
  }

  async function upload() {
    let added = 0;
    setDone(0);
    for (const [i, w] of list.entries()) {
      setDone(i);
      patch(w.key, { error: "" });
      const error = await one(w);
      if (error) patch(w.key, { error });
      else {
        added += 1;
        drop(w.key);
      }
    }
    setDone(null);
    if (added) onUploaded(added);
  }

  const missing = list.filter((w) => w.alt.trim().length < 3).length;

  return (
    <section className="sx-card sf-add" aria-label="Add photos">
      <div
        className="sf-drop"
        data-over={over ? "" : undefined}
        data-small={list.length ? "" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer.files);
        }}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V5m0 0L7.5 9.5M12 5l4.5 4.5M5 16v2.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V16" />
        </svg>
        <p>
          <b>{list.length ? "Add more photos" : "Add your photos"}</b>
          <span>Drag them here, or choose from your phone or computer. JPEG, PNG or WebP, up to 12 MB each.</span>
        </p>
        <label className="sx-btn sx-primary sf-pick">
          <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Choose photos" disabled={busy} onChange={(e) => add(e.target.files)} />
          Choose photos
        </label>
      </div>

      {list.length ? (
        <>
          <ul className="sf-queue">
            {list.map((w) => (
              <li key={w.key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.preview} alt="" />
                <label className="sf-field">
                  <span>Describe it in a few words</span>
                  <input value={w.alt} maxLength={300} disabled={busy} placeholder="A bride laughing with her mother" onChange={(e) => patch(w.key, { alt: e.target.value, error: "" })} />
                  {w.error ? (
                    <small role="alert" className="sf-bad">
                      {w.error}
                    </small>
                  ) : null}
                </label>
                <button type="button" className="sf-x" aria-label={`Do not upload ${w.file.name}`} disabled={busy} onClick={() => drop(w.key)}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <div className="sf-send">
            <p>Only add photos you took or may use, of people who are happy to be shown.</p>
            <button type="button" className="sx-btn sx-primary" disabled={busy || missing > 0} onClick={upload}>
              {busy ? `Uploading ${(done ?? 0) + 1}…` : list.length === 1 ? "Upload photo" : `Upload ${list.length} photos`}
            </button>
            {missing > 0 && !busy ? <small>{missing === 1 ? "One photo still needs a description." : `${missing} photos still need a description.`}</small> : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
