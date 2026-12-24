"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { deletePhotoAction, finishPhotoUploadAction, startPhotoUploadAction, updatePhotoAltAction } from "@/app/[lang]/(portal)/creator/actions";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export type PhotoItem = { id: string; status: string; alt: string; thumb: string | null; reason: string | null };

const STATUS: Record<string, string> = {
  pending: "Waiting for the team",
  processing: "Being prepared",
  approved: "Approved",
  rejected: "Not approved",
};

/** Upload photos straight to storage, then let the server prepare the website copies and queue them for the team. */
export function PhotoManager({ items, min }: { items: PhotoItem[]; min: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function upload() {
    // Read the chosen file when the button is pressed, so it works even if the page had not finished loading when it was chosen.
    const file = input.current?.files?.[0];
    if (!file) return setMsg({ ok: false, text: "Choose a photo first." });
    setBusy(true);
    setMsg(null);
    try {
      const start = await startPhotoUploadAction({ type: file.type, size: file.size });
      if (!start.ok) return setMsg({ ok: false, text: start.error });
      const { error } = await createBrowserSupabase().storage.from("portfolio-originals").uploadToSignedUrl(start.path, start.token, file, { contentType: file.type });
      if (error) return setMsg({ ok: false, text: "The upload did not finish. Please try again." });
      const done = await finishPhotoUploadAction({ path: start.path, alt });
      if (!done.ok) return setMsg({ ok: false, text: done.error });
      setAlt("");
      if (input.current) input.current.value = "";
      setMsg({ ok: true, text: "Added. The team will look at it soon." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const counted = items.filter((i) => i.status !== "rejected").length;
  return (
    <section className="cs-panel">
      <h2>Your photos</h2>
      <p className="cs-lead">
        Add at least {min} of your best photos to send your page for approval. Every photo is looked at by the team before customers see it.
        You have {counted}.
      </p>

      <div className="cs-upload">
        <label className="cs-f">
          <span>Choose a photo (JPEG, PNG or WebP, up to 12 MB)</span>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={() => setMsg(null)} />
        </label>
        <label className="cs-f">
          <span>Describe it in a few words</span>
          <input value={alt} maxLength={300} placeholder="A bride laughing with her mother before the wedding" onChange={(e) => setAlt(e.target.value)} />
        </label>
        <label className="cs-chk cs-chk-note">
          <span>Only add photos you took, or have the right to use, and that the people in them are happy to be shown.</span>
        </label>
        <button type="button" className="cs-go" disabled={busy || alt.trim().length < 3} onClick={upload}>
          {busy ? "Uploading…" : "Add photo"}
        </button>
        {msg ? <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "cs-saved" : "cs-error"}>{msg.text}</p> : null}
      </div>

      {items.length > 0 ? (
        <ul className="cs-photos-grid">
          {items.map((i) => (
            <PhotoCard key={i.id} item={i} onChanged={() => router.refresh()} />
          ))}
        </ul>
      ) : (
        <p className="cs-empty">No photos yet.</p>
      )}
    </section>
  );
}

function PhotoCard({ item, onChanged }: { item: PhotoItem; onChanged: () => void }) {
  const [alt, setAlt] = useState(item.alt);
  const [note, setNote] = useState<string | null>(null);
  return (
    <li data-s={item.status}>
      {/* Already a small WebP made by our own server, so the optimiser has nothing to add. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {item.thumb ? <img src={item.thumb} alt={item.alt} loading="lazy" /> : <span className="cs-nothumb" />}
      <em>{STATUS[item.status] ?? item.status}</em>
      {item.reason ? <small className="cs-warn">{item.reason}</small> : null}
      <input aria-label="Describe the photo" value={alt} maxLength={300} onChange={(e) => setAlt(e.target.value)} />
      <div className="cs-row">
        <button type="button" className="cs-link" disabled={alt === item.alt} onClick={async () => { const r = await updatePhotoAltAction(item.id, alt); setNote(r.ok ? "Saved" : r.error); onChanged(); }}>Save words</button>
        <button type="button" className="cs-del" onClick={async () => { if (confirm("Remove this photo?")) { await deletePhotoAction(item.id); onChanged(); } }}>Remove</button>
      </div>
      {note ? <small>{note}</small> : null}
    </li>
  );
}
