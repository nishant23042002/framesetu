"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { setCoverAction } from "@/app/[lang]/(portal)/creator/actions";
import { CheckIcon, CloseIcon } from "@/components/ui/icons";

/**
 * "Change": the photo at the top of the public page is picked from the creator's approved photos, so nothing
 * new has to wait for the team. A native dialog: Escape, the backdrop and the close button all shut it.
 */
export function CoverPicker({
  photos,
  coverId,
  photosHref,
}: {
  photos: { id: string; alt: string; thumb: string }[];
  coverId: string | null;
  photosHref: string;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  // Nothing chosen means the first photo is the cover.
  const current = photos.some((p) => p.id === coverId) ? coverId : (photos[0]?.id ?? null);

  const close = () => box.current?.close();
  const choose = (id: string | null) =>
    start(async () => {
      setError("");
      const r = await setCoverAction(id);
      if (!r.ok) return setError(r.error);
      close();
    });

  return (
    <>
      <button
        type="button"
        className="sx-btn sx-tint"
        aria-haspopup="dialog"
        aria-label="Change cover photo"
        onClick={() => {
          setError("");
          setOpen(true);
          box.current?.showModal();
        }}
      >
        Change
      </button>
      <dialog
        ref={box}
        className="mp-dialog"
        aria-labelledby="mp-cover-title"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="mp-dialog-head">
          <div>
            <h2 id="mp-cover-title">Your cover photo</h2>
            <p>It sits at the top of your public page.</p>
          </div>
          <button type="button" className="mp-dialog-x" aria-label="Close" onClick={close}>
            <CloseIcon />
          </button>
        </div>
        {/* The photos load only when the window is open. */}
        {open ? (
          photos.length > 0 ? (
            <ul className="mp-picks">
              {photos.map((p, i) => (
                <li key={p.id}>
                  <button type="button" aria-pressed={p.id === current} aria-label={p.alt || `Photo ${i + 1}`} disabled={busy} onClick={() => choose(p.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.thumb} alt="" loading="lazy" />
                    {p.id === current ? (
                      <span aria-hidden="true">
                        <CheckIcon />
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mp-dialog-empty">
              Your cover is picked from photos the team has approved, and there are none yet.{" "}
              <Link href={photosHref} onClick={close}>
                Add photos
              </Link>
            </p>
          )
        ) : null}
        {coverId ? (
          <button type="button" className="mp-dialog-reset" disabled={busy} onClick={() => choose(null)}>
            Use my first photo
          </button>
        ) : null}
        {error ? (
          <p className="mp-dialog-error" role="alert">
            {error}
          </p>
        ) : null}
      </dialog>
    </>
  );
}
