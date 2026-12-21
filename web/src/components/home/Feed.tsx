"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { buttonClass } from "@/components/ui/Button";
import { CloseIcon, PinIcon, VerifiedIcon } from "@/components/ui/icons";
import { toggleShortlist, useShortlist } from "@/lib/shortlist/store";
import { SaveButton } from "./SaveButton";
import { useExplore } from "./ExploreContext";

export type FeedTileData = {
  id: string;
  creatorId: string;
  creatorName: string;
  categorySlug: string;
  service: string;
  town: string | null;
  aspect: string;
  art: string;
  isDemo: boolean;
  role: string;
  badge: string;
};

export type FeedCopy = {
  filter: string;
  all: string;
  /** Templates keep their {placeholders}. */
  open: string;
  save: string;
  remove: string;
  seeAll: string;
  peek: string;
  close: string;
  viewProfile: string;
  saveButton: string;
  removeButton: string;
  demo: string;
};

const fill = (template: string, vars: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

/**
 * Inspiration feed: filter chips by category, a masonry of tiles that each lead to exactly one creator,
 * and a work peek (a native dialog: it traps focus, closes on Escape and gives focus back to the tile).
 * The tile pictures are generated placeholder art and every tile carries a "Demo data" label while the
 * creators are demo creators. "See all work" and "View creator profile" appear only when the browse
 * pages exist (the discover switch is on).
 */
export function Feed({
  tiles,
  chips,
  copy,
  discoverHref,
  profileHref,
}: {
  tiles: FeedTileData[];
  chips: { slug: string; label: string }[];
  copy: FeedCopy;
  /** Address of "See all work", or undefined while it does not exist. */
  discoverHref?: string;
  /** Address of a creator's profile page, or undefined while it does not exist. */
  profileHref?: (creatorId: string) => string;
}) {
  const { category: filter, setCategory: setFilter } = useExplore();
  const [peekId, setPeekId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const list = useShortlist();

  const shown = tiles.filter((t) => filter === "all" || t.categorySlug === filter);
  const peek = tiles.find((t) => t.id === peekId) ?? null;

  function open(id: string) {
    setPeekId(id);
    // The dialog element is rendered once the tile is chosen; open it on the next frame.
    requestAnimationFrame(() => dialogRef.current?.showModal());
  }
  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <div className="chips" role="group" aria-label={copy.filter} style={{ marginBottom: 28 }}>
        <Chip pressed={filter === "all"} onClick={() => setFilter("all")}>
          {copy.all}
        </Chip>
        {chips.map((c) => (
          <Chip key={c.slug} pressed={filter === c.slug} onClick={() => setFilter(c.slug)}>
            {c.label}
          </Chip>
        ))}
      </div>

      <div className="mas">
        {shown.map((t, i) => (
          <article
            key={t.id}
            className={i >= 6 ? "tile frame hm" : "tile frame"}
            style={{ aspectRatio: t.aspect, background: t.art }}
          >
            {t.isDemo ? <span className="demo-tag">{copy.demo}</span> : null}
            <button
              type="button"
              className="tile-hit"
              aria-label={fill(copy.open, { service: t.service, creator: t.creatorName })}
              onClick={() => open(t.id)}
            />
            <SaveButton
              creator={{ id: t.creatorId, name: t.creatorName, art: t.art }}
              saveLabel={fill(copy.save, { name: t.creatorName })}
              removeLabel={fill(copy.remove, { name: t.creatorName })}
            />
            <div className="tcap">
              <b>{t.service}</b>
              {t.creatorName}
              {t.town ? ` · ${t.town}` : ""}
            </div>
          </article>
        ))}
      </div>

      {discoverHref ? (
        <div className="see-all">
          <Link className={buttonClass("outline")} href={discoverHref}>
            {copy.seeAll}
          </Link>
        </div>
      ) : null}

      {peek ? (
        <dialog
          ref={dialogRef}
          className="peek"
          aria-label={copy.peek}
          onClose={() => setPeekId(null)}
          onClick={(e) => {
            if (e.target === dialogRef.current) close();
          }}
        >
          <button type="button" className="x" aria-label={copy.close} onClick={close}>
            <CloseIcon />
          </button>
          <div className="peek-art" style={{ background: peek.art }}>
            {peek.isDemo ? <span className="demo-tag">{copy.demo}</span> : null}
          </div>
          <div className="peek-body">
            <p className="type-eyebrow">{peek.service}</p>
            <h3>{peek.creatorName}</h3>
            <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
              {peek.role}
              {peek.town ? (
                <>
                  {" · "}
                  <PinIcon width={14} height={14} />
                  {peek.town}
                </>
              ) : null}
            </p>
            <p className="vb" style={{ marginTop: 10 }}>
              <VerifiedIcon />
              {peek.badge}
            </p>
            <div className="peek-row">
              {profileHref ? (
                <Link className={buttonClass("primary")} href={profileHref(peek.creatorId)}>
                  {copy.viewProfile}
                </Link>
              ) : null}
              <button
                type="button"
                className={buttonClass("outline")}
                onClick={() => toggleShortlist({ id: peek.creatorId, name: peek.creatorName, art: peek.art })}
              >
                {list.some((i) => i.id === peek.creatorId) ? copy.removeButton : copy.saveButton}
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
