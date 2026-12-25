"use client";

import { useEffect, useRef, useState } from "react";
import { BookmarkIcon } from "@/components/ui/icons";
import { toggleShortlist, useShortlist } from "@/lib/shortlist/store";

/** Keep this creator for later (the shortlist, held in this browser), and send their page on. */
export function PageTools({ creator, path }: { creator: { id: string; name: string; art: string }; path: string }) {
  const saved = useShortlist().some((i) => i.id === creator.id);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(""), 2600);
    return () => window.clearTimeout(t);
  }, [said]);

  async function share() {
    const url = `${window.location.origin}${path}`;
    if (window.matchMedia("(pointer: coarse)").matches && navigator.share) {
      await navigator.share({ title: creator.name, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setSaid("Link copied");
    } catch {
      setSaid("Copy the address above");
    }
  }

  return (
    <div className="pg-tools">
      <button type="button" className="pg-tool" aria-pressed={saved} onClick={() => toggleShortlist(creator)}>
        <BookmarkIcon aria-hidden="true" />
        {saved ? "Saved" : "Save"}
      </button>
      <button type="button" className="pg-tool" onClick={share}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 15V4m0 0L8 8m4-4l4 4M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7" />
        </svg>
        <span aria-live="polite">{said || "Share"}</span>
      </button>
    </div>
  );
}

/** The parts of the page, kept in reach while reading; the one on screen is marked. */
export function SectionTabs({ tabs }: { tabs: { id: string; label: string }[] }) {
  const [on, setOn] = useState(tabs[0]?.id ?? "");
  const bar = useRef<HTMLElement>(null);
  const key = tabs.map((t) => t.id).join();

  useEffect(() => {
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = key.split(",").find((id) => seen.get(id));
        if (first) setOn(first);
      },
      // The band just under the header and these tabs: whichever part is in it is the one being read.
      { rootMargin: "-140px 0px -55% 0px" },
    );
    for (const id of key.split(",")) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);

  // On a phone the row scrolls sideways: keep the marked tab in view without moving the page.
  useEffect(() => {
    const row = bar.current;
    const link = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (row && link) row.scrollTo({ left: link.offsetLeft - row.clientWidth / 2 + link.clientWidth / 2, behavior: "smooth" });
  }, [on]);

  return (
    <nav ref={bar} className="pg-tabs" aria-label="Parts of this page">
      {tabs.map((t) => (
        <a
          key={t.id}
          href={`#${t.id}`}
          aria-current={on === t.id ? "true" : undefined}
          onClick={(e) => {
            // Scrolled here rather than by the page's smooth-scroll helper, so the heading lands just under
            // these tabs on every screen.
            e.preventDefault();
            e.stopPropagation();
            setOn(t.id);
            const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            document.getElementById(t.id)?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
            window.history.replaceState(window.history.state, "", `#${t.id}`);
          }}
        >
          {t.label}
        </a>
      ))}
    </nav>
  );
}
