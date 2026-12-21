"use client";

import { useId, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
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
 * The smart search bar: the box and the typeahead only. Real search (results, typo tolerance, filters)
 * is built in M2b, so a submit shows a plain note instead of results and nothing is invented. The
 * suggestions are real service, style and place names from the database. They open above the deck
 * (z-index) and work with the arrow keys, Enter and Escape.
 */
export function HeroSearch({
  suggestions,
  popular,
  copy,
}: {
  suggestions: SearchSuggestion[];
  popular: string[];
  copy: SearchCopy;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [note, setNote] = useState(false);
  const listId = useId();
  const inputId = useId();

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

  function choose(label: string) {
    setQuery(label);
    setOpen(false);
    setActive(-1);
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
    setNote(true);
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
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKey}
          />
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
                      // mousedown, not click, so the input keeps focus long enough to take the choice
                      onMouseDown={(e) => {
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

      {popular.length > 0 ? (
        <div className="pop">
          <span>{copy.popularLabel}</span>
          {popular.map((label) => (
            <button
              key={label}
              type="button"
              className="min-h-[44px] rounded-full border border-line px-4 text-[13px] text-ink transition-[border-color] duration-200 hover:border-bracket sm:min-h-[36px]"
              onClick={() => {
                setQuery(label);
                setNote(false);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
