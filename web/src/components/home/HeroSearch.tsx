"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { SearchIcon } from "@/components/ui/icons";

export type SearchCopy = {
  label: string;
  placeholder: string;
  button: string;
  popularLabel: string;
  groupPopular: string;
  groupServices: string;
  groupStyles: string;
  groupPlaces: string;
  noMatch: string;
  soon: string;
};

export type SearchSuggestion = { group: "services" | "styles" | "places"; label: string };

type Group = { key: string; title: string; items: string[] };

/**
 * The smart search bar: the box and the typeahead. A search (or a chosen suggestion) goes to the creator
 * list at `action`; without one, a plain note says search is coming. The suggestions are real service, style
 * and place names from the database. They open above the deck (z-index) and work with the arrow keys, Enter
 * and Escape.
 */
export function HeroSearch({
  suggestions,
  popular,
  copy,
  action,
}: {
  suggestions: SearchSuggestion[];
  popular: string[];
  copy: SearchCopy;
  /** The page that lists search results. */
  action?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [note, setNote] = useState(false);
  const [focused, setFocused] = useState(false);
  const [cycle, setCycle] = useState<{ cur: number; prev: number }>({ cur: 0, prev: -1 });
  const listId = useId();
  const inputId = useId();

  // The popular searches take turns inside the empty search box (they used to be a row of chips under it).
  // It pauses while the box has focus, while the tab is hidden, and with reduced motion (the first one stays).
  const rotating = popular.length > 1 && query === "" && !focused;
  useEffect(() => {
    if (!rotating) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setCycle((c) => ({ cur: (c.cur + 1) % popular.length, prev: c.cur }));
    }, 3200);
    return () => window.clearInterval(id);
  }, [rotating, popular.length]);

  const groups: Group[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return popular.length ? [{ key: "popular", title: copy.groupPopular, items: popular }] : [];
    }
    const pick = (g: SearchSuggestion["group"], title: string): Group => ({
      key: g,
      title,
      items: suggestions
        .filter((s) => s.group === g && s.label.toLowerCase().includes(q))
        .slice(0, 3)
        .map((s) => s.label),
    });
    return [
      pick("services", copy.groupServices),
      pick("styles", copy.groupStyles),
      pick("places", copy.groupPlaces),
    ].filter((g) => g.items.length > 0);
  }, [query, suggestions, popular, copy]);

  const flat = groups.flatMap((g) => g.items);
  const showList = open && (groups.length > 0 || query.trim().length > 0);

  function search(text: string) {
    if (!action) return setNote(true);
    const q = text.trim();
    router.push(q ? `${action}?q=${encodeURIComponent(q)}` : action);
  }

  function choose(label: string) {
    setQuery(label);
    setOpen(false);
    setActive(-1);
    if (action) search(label);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (flat.length ? (i + 1) % flat.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (flat.length ? (i <= 0 ? flat.length - 1 : i - 1) : -1));
    } else if (e.key === "Enter" && open && active >= 0 && flat[active]) {
      e.preventDefault();
      choose(flat[active] as string);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setOpen(false);
    search(query);
  }

  let counter = -1;

  return (
    <div className="srch">
      <form role="search" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor={inputId}>
          {copy.label}
        </label>
        <div className="sbox">
          <SearchIcon />
          <div className="sfield">
            <input
              id={inputId}
              type="text"
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
              autoComplete="off"
              placeholder={copy.placeholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
                setActive(-1);
                setNote(false);
              }}
              onFocus={() => {
                setOpen(true);
                setFocused(true);
              }}
              onBlur={() => {
                setOpen(false);
                setFocused(false);
              }}
              onKeyDown={onKey}
            />
            {query === "" && popular.length > 0 ? (
              <span className="sph" aria-hidden="true">
                <span className="sph-k">{copy.popularLabel}</span>
                {cycle.prev >= 0 && cycle.prev !== cycle.cur ? (
                  <span className="sph-t sph-out" key={`o${cycle.prev}-${cycle.cur}`}>
                    {popular[cycle.prev]}
                  </span>
                ) : null}
                <span className={cycle.prev >= 0 ? "sph-t sph-in" : "sph-t"} key={`i${cycle.cur}`}>
                  {popular[cycle.cur]}
                </span>
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            className="btn-search inline-flex min-h-[44px] items-center justify-center rounded-full border border-btn bg-btn text-[15px] font-medium text-btn-fg"
            aria-label={copy.button}
          >
            <span className="stx">{copy.button}</span>
            <SearchIcon className="sico" />
          </button>
        </div>
      </form>

      <div
        id={listId}
        role="listbox"
        aria-label={copy.label}
        hidden={!showList}
        className={showList ? "sug" : undefined}
      >
        {showList ? (
          groups.length > 0 ? (
            groups.map((g) => (
              <div key={g.key} role="group" aria-label={g.title}>
                <p className="sug-h" aria-hidden="true">
                  {g.title}
                </p>
                {g.items.map((label) => {
                  counter += 1;
                  const i = counter;
                  return (
                    <div
                      key={`${g.key}-${label}`}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      // Pointer down runs before input blur on both touch screens and mice.
                      onPointerDown={(e) => {
                        e.preventDefault();
                        choose(label);
                      }}
                    >
                      {label}
                    </div>
                  );
                })}
              </div>
            ))
          ) : (
            <p className="none">{copy.noMatch}</p>
          )
        ) : null}
      </div>

      {note ? (
        <p className="search-note" role="status">
          {copy.soon}
        </p>
      ) : null}
    </div>
  );
}
