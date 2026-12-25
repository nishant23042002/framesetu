"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type SVGProps,
} from "react";
import type { SearchSuggestion } from "@/components/home/HeroSearch";
import {
  ArrowRightIcon,
  CameraIcon,
  CloseIcon,
  CornerDownLeftIcon,
  PaletteIcon,
  PinIcon,
  SearchIcon,
} from "@/components/ui/icons";
import type { HeaderCopy } from "./HeaderBar";
import { NAV_ICONS } from "./nav-icons";

type Kind = "jump" | "popular" | "services" | "styles" | "places";
type Row = { key: string; group: string; label: string; kind: Kind; iconId?: string; href?: string };
type JumpLink = { id: string; label: string; href: string };
type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const KIND_ICONS: Record<Exclude<Kind, "jump">, IconComponent> = {
  popular: SearchIcon,
  services: CameraIcon,
  styles: PaletteIcon,
  places: PinIcon,
};

/**
 * The search palette (Ctrl or Cmd K, "/" or the search button). It is a native modal dialog, so the
 * browser handles the focus trap, Escape and the inert page behind it. It offers the same real service,
 * style and place names as the home search; choosing one, or typing and pressing Enter, opens the creator
 * list. It is also a quick way to jump to any section or page. An example search cycles inside the empty
 * box. Opened from the keyboard it appears at once (no animation for something used many times a day).
 */
export function SearchPalette({
  instant,
  initialQuery,
  copy,
  suggestions,
  popular,
  jump,
  searchHref,
  onClose,
}: {
  instant: boolean;
  initialQuery: string;
  copy: HeaderCopy;
  suggestions: SearchSuggestion[];
  popular: string[];
  jump: JumpLink[];
  /** The page that lists search results; null while it is not built. */
  searchHref: string | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState(initialQuery);
  const [active, setActive] = useState(0);
  const [note, setNote] = useState(false);
  const [sample, setSample] = useState(0);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(0);

  // Closing plays a short exit (the card lifts away, the scrim fades) before the dialog goes. Opened from the
  // keyboard, or with reduced motion, it goes at once.
  const requestClose = useCallback(() => {
    if (closeTimer.current) return;
    if (instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(onClose, 180);
  }, [instant, onClose]);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Example searches that cycle in the empty box (still when the visitor asks for less motion).
  const examples = useMemo(
    () => (popular.length ? popular : suggestions.map((s) => s.label)).slice(0, 5),
    [popular, suggestions],
  );
  useEffect(() => {
    if (examples.length < 2 || query) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setSample((n) => n + 1), 2600);
    return () => window.clearInterval(id);
  }, [examples, query]);
  const example = examples.length ? examples[sample % examples.length] : undefined;

  const rows: Row[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const jumps: Row[] = jump
      .filter((j) => !q || j.label.toLowerCase().includes(q))
      .map((j) => ({
        key: `j-${j.id}`,
        group: copy.jumpTo,
        label: j.label,
        href: j.href,
        kind: "jump",
        iconId: j.id,
      }));
    const results = (text: string) =>
      searchHref ? `${searchHref}?q=${encodeURIComponent(text)}` : undefined;
    if (!q) {
      return [
        ...jumps,
        ...popular.map((label): Row => ({
          key: `p-${label}`,
          group: copy.groupPopular,
          label,
          kind: "popular",
          href: results(label),
        })),
      ];
    }
    const pick = (group: SearchSuggestion["group"], title: string): Row[] =>
      suggestions
        .filter((s) => s.group === group && s.label.toLowerCase().includes(q))
        .slice(0, 4)
        .map((s) => ({ key: `${group}-${s.label}`, group: title, label: s.label, kind: group, href: results(s.label) }));
    // What was typed comes first, so Enter searches for exactly that.
    const typed: Row[] = searchHref
      ? [{ key: "typed", group: copy.search, label: query.trim(), kind: "popular", href: results(query.trim()) }]
      : [];
    return [
      ...typed,
      ...jumps,
      ...pick("services", copy.groupServices),
      ...pick("styles", copy.groupStyles),
      ...pick("places", copy.groupPlaces),
    ];
  }, [query, jump, popular, suggestions, copy, searchHref]);

  const selected = Math.min(active, Math.max(rows.length - 1, 0));

  useEffect(() => {
    document.getElementById(`${listId}-${selected}`)?.scrollIntoView({ block: "nearest" });
  }, [selected, listId]);

  function activate(row: Row | undefined) {
    if (!row) return;
    if (row.href) {
      router.push(row.href);
      requestClose();
    } else {
      setQuery(row.label);
      setActive(0);
      setNote(true);
    }
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(rows.length ? (selected + 1) % rows.length : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(rows.length ? (selected - 1 + rows.length) % rows.length : 0);
    } else if (event.key === "Enter") {
      event.preventDefault();
      activate(rows[selected]);
    }
  }

  const groups: { title: string; items: { row: Row; index: number }[] }[] = [];
  rows.forEach((row, index) => {
    const last = groups[groups.length - 1];
    if (last && last.title === row.group) last.items.push({ row, index });
    else groups.push({ title: row.group, items: [{ row, index }] });
  });

  return (
    <dialog
      ref={dialogRef}
      className="hdr-pal"
      data-instant={instant ? "" : undefined}
      data-closing={closing ? "" : undefined}
      aria-label={copy.searchDialog}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="hdr-pal-card" data-lenis-prevent data-ph={example && !query ? "" : undefined}>
        <div className="hdr-pal-top">
          <SearchIcon strokeWidth={1.5} />
          <div className="hdr-pal-field">
            <input
              className="hdr-pal-input"
              type="text"
              role="combobox"
              aria-label={copy.search}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={rows.length ? `${listId}-${selected}` : undefined}
              autoComplete="off"
              autoFocus
              placeholder={copy.searchPlaceholder}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
                setNote(false);
              }}
              onKeyDown={onKey}
            />
            {example && !query ? (
              <span key={example} className="hdr-pal-ph" aria-hidden="true">
                {copy.searchTry.replace("{q}", example)}
              </span>
            ) : null}
          </div>
          <button type="button" className="hdr-ico" onClick={requestClose}>
            <span className="sr-only">{copy.searchClose}</span>
            <CloseIcon strokeWidth={1.5} />
          </button>
        </div>

        <div id={listId} role="listbox" aria-label={copy.search} className="hdr-pal-list">
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <p className="hdr-pal-h" aria-hidden="true">
                {group.title}
              </p>
              {group.items.map(({ row, index }) => {
                const Icon =
                  row.kind === "jump"
                    ? row.iconId
                      ? NAV_ICONS[row.iconId]
                      : undefined
                    : KIND_ICONS[row.kind];
                return (
                  <div
                    key={row.key}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={index === selected}
                    className="hdr-pal-opt"
                    // Keep focus in the input while a mouse picks a row.
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseMove={() => setActive(index)}
                    onClick={() => activate(row)}
                  >
                    <span className="ic" aria-hidden="true">
                      {Icon ? (
                        <Icon width={18} height={18} strokeWidth={1.5} />
                      ) : (
                        <ArrowRightIcon width={18} height={18} strokeWidth={1.5} />
                      )}
                    </span>
                    <span className="t">{row.label}</span>
                    {index === selected ? (
                      <CornerDownLeftIcon
                        className="go"
                        width={16}
                        height={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
          {rows.length === 0 && query.trim() ? <p className="hdr-pal-none">{copy.noMatch}</p> : null}
        </div>

        {note ? (
          <p className="hdr-pal-note" role="status">
            {copy.soon}
          </p>
        ) : null}

        <p className="hdr-pal-keys" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {copy.kbdNavigate}
          </span>
          <span>
            <kbd>↵</kbd> {copy.kbdSelect}
          </span>
          <span>
            <kbd>esc</kbd> {copy.kbdClose}
          </span>
        </p>
      </div>
    </dialog>
  );
}
