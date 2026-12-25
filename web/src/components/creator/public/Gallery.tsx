"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ReportButton, type ReportLabels } from "@/components/creator/ReportButton";

export type GalleryPhoto = { id: string; alt: string; small: string | null; large: string | null; srcSet: string; blur: string | null };

/** How many show before "See all"; the rest are one press away. */
const FIRST = 9;

/**
 * The creator's photos as a grid, and a full-screen viewer: arrows, arrow keys or a swipe move between photos,
 * Escape closes it, and focus returns to the photo that was opened.
 */
export function Gallery({ photos, name, report }: { photos: GalleryPhoto[]; name: string; report: ReportLabels }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const swipe = useRef<number | null>(null);
  const photo = at === null ? null : photos[at];

  const open = (i: number) => {
    setAt(i);
    dialog.current?.showModal();
  };
  const step = (by: number) => setAt((i) => (i === null ? i : (i + by + photos.length) % photos.length));

  function key(e: KeyboardEvent) {
    // The report form opens on top of the viewer: its arrow keys are its own.
    if ((e.target as HTMLElement).closest("dialog") !== dialog.current) return;
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  }
  function up(e: PointerEvent) {
    if (swipe.current === null) return;
    const moved = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(moved) > 48) step(moved < 0 ? 1 : -1);
  }

  const arrow = (d: string): ReactNode => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );

  return (
    <>
      <ul className="cs-pub-grid pg-grid" data-count={Math.min(photos.length, 3)}>
        {photos.map((p, i) => (
          <li key={p.id} hidden={!all && i >= FIRST}>
            <button type="button" data-photo={p.id} onClick={() => open(i)} aria-label={`Open photo ${i + 1} of ${photos.length}: ${p.alt || name}`}>
              {p.small ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.small}
                  srcSet={p.srcSet || undefined}
                  sizes={i === 0 ? "(min-width: 900px) 520px, 100vw" : "(min-width: 900px) 260px, 50vw"}
                  alt={p.alt}
                  loading={i < 3 ? "eager" : "lazy"}
                  style={p.blur ? { backgroundImage: `url(${p.blur})` } : undefined}
                />
              ) : (
                <span className="pg-soon">Photo</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {photos.length > FIRST ? (
        <button type="button" className="pg-more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
          {all ? "Show fewer photos" : `See all ${photos.length} photos`}
        </button>
      ) : null}

      <dialog ref={dialog} className="pg-viewer" aria-label={`Photos by ${name}`} onClose={(e) => e.target === dialog.current && setAt(null)} onKeyDown={key}>
        {photo ? (
          <div className="pg-viewer-in">
            <div className="pg-viewer-top">
              <span>
                {at! + 1} of {photos.length}
              </span>
              <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
                {arrow("M6 6l12 12M18 6L6 18")}
              </button>
            </div>
            <figure
              onPointerDown={(e) => (swipe.current = e.clientX)}
              onPointerUp={up}
              onPointerCancel={() => (swipe.current = null)}
            >
              {photo.large ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={photo.id} src={photo.large} alt={photo.alt} draggable={false} />
              ) : (
                <span className="pg-soon">Photo</span>
              )}
              <figcaption>{photo.alt}</figcaption>
            </figure>
            <div className="pg-viewer-foot">
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)} disabled={photos.length < 2}>
                {arrow("M15 6l-6 6 6 6")}
              </button>
              <ReportButton key={photo.id} targetType="item" targetId={photo.id} labels={report} />
              <button type="button" aria-label="Next photo" onClick={() => step(1)} disabled={photos.length < 2}>
                {arrow("M9 6l6 6-6 6")}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
