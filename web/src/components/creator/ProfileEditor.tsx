"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { saveProfileAction } from "@/app/[lang]/(portal)/creator/actions";
import { extrasFor, type Profile } from "@/config/creator-studio";
import {
  AboutTexts,
  ExperienceFields,
  ExtrasBlock,
  GearBlock,
  LanguageFields,
  LinksBlock,
  NamesBlock,
  OfferBlock,
  PhonesBlock,
  PriceFields,
  ServicesBlock,
  TeachBlock,
  WhereBlock,
} from "@/components/studio/studio-blocks";
import { StudioContext } from "@/components/studio/studio-context";
import { parseAmount, rupees } from "@/lib/studio-parse";

const IDS = ["name", "contact", "experience", "services", "price", "about", "gear", "courses", "more", "links"] as const;
type GroupId = (typeof IDS)[number];

type Group = { id: GroupId; label: string; why: string; summary: string | null; optional?: boolean; body: ReactNode };

/** The part of the address after "#" names a group. "#logo" is the picture, which sits with the name. */
function groupFromHash(): GroupId | null {
  const h = window.location.hash.slice(1);
  if (h === "logo") return "name";
  return IDS.find((id) => id === h) ?? null;
}

const few = (list: string[]) => (list.length > 3 ? `${list.slice(0, 3).join(", ")} and ${list.length - 3} more` : list.join(", "));

/**
 * The creator's details, one group at a time: a list of the groups (what is in each, and what is missing), and the
 * fields of the chosen one. On a phone the list and the group are two views; on a wide screen they sit side by side.
 */
export function ProfileEditor({
  initial,
  year,
  logo,
}: {
  initial: { profile: Profile; services: string[]; styles: string[] };
  year: number;
  /** The picture upload, shown with the name. */
  logo: ReactNode;
}) {
  const router = useRouter();
  const [p, setP] = useState<Profile>(initial.profile);
  const [services, setServices] = useState(initial.services);
  const [styles, setStyles] = useState(initial.styles);
  const [saved, setSaved] = useState(() => JSON.stringify([initial.profile, initial.services, initial.styles]));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [group, setGroup] = useState<GroupId | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  const now = JSON.stringify([p, services, styles]);
  const dirty = now !== saved;

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setError("");
    setP((x) => ({ ...x, [k]: v }));
  };
  const ctx = {
    year, p, set, services, setServices, styles, setStyles,
    albums: [], setAlbums: () => undefined, photoSet: true, setPhotoSet: () => undefined, coverSet: true, setCoverSet: () => undefined,
  };

  // Follow the address: a link from "My page" opens its group, and the back button returns to the list.
  useEffect(() => {
    const read = () => setGroup(groupFromHash());
    const frame = requestAnimationFrame(read);
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, []);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [group]);

  // Changes that are not saved are not lost by accident.
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => e.preventDefault();
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, window.location.href);
      if (url.origin === window.location.origin && url.pathname === window.location.pathname) return;
      if (!window.confirm("Your changes are not saved. Leave without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const numbers = p.phones.map((x) => x.number.trim()).filter(Boolean);
  const amount = parseAmount(p.price);
  const gearCount = p.gear.cameras.length + p.gear.lenses.length + p.gear.lights.length;
  const courses = p.courses.filter((c) => c.name.trim()).length;
  const extras = Object.values(p.extras).filter((v) => v === true || (typeof v === "string" && v.trim())).length;
  const links = [p.instagram && "Instagram", p.youtube && "YouTube", p.facebook && "Facebook"].filter(Boolean) as string[];
  const where = [p.since && `Since ${p.since}`, p.areas.length && `${p.areas.length} ${p.areas.length === 1 ? "area" : "areas"}`, p.languages.length && few(p.languages)].filter(Boolean);
  const written = [p.about.en.trim() && "English", p.about.mr.trim() && "Marathi"].filter(Boolean);
  const shoots = p.crafts.includes("photography") || p.crafts.includes("videography");

  const groups: Group[] = [
    {
      id: "name",
      label: "Name and picture",
      why: "How customers know you, at the top of your page.",
      summary: p.business.trim() || null,
      body: (
        <>
          <div id="logo">{logo}</div>
          <div className="cs-block">
            <NamesBlock />
          </div>
        </>
      ),
    },
    {
      id: "services",
      label: "Services and style",
      why: "What you do. Customers find you by these.",
      summary: services.length ? few(services) : null,
      body: (
        <>
          <div className="cs-block cs-top0">
            <h3>What kind of work is it?</h3>
            <OfferBlock />
          </div>
          <div className="cs-block">
            <ServicesBlock />
          </div>
        </>
      ),
    },
    {
      id: "price",
      label: "Price",
      why: "A starting price helps the right customers enquire.",
      summary: p.quoteOnly ? "A quote for each job" : amount ? `From ${rupees(amount)} ${p.unit}` : null,
      body: <PriceFields />,
    },
    {
      id: "about",
      label: "About you",
      why: "A few lines in your own words.",
      summary: written.length ? `Written in ${written.join(" and ")}` : null,
      body: <AboutTexts />,
    },
    {
      id: "experience",
      label: "Experience and areas",
      why: "Since when, where you work and what you speak.",
      summary: where.length ? where.join(" · ") : null,
      body: (
        <>
          <div className="sp-first">
            <ExperienceFields />
          </div>
          <WhereBlock />
          <LanguageFields />
        </>
      ),
    },
    {
      id: "contact",
      label: "Contact numbers",
      why: "Never shown on your page.",
      summary: numbers.length ? numbers.join(", ") : null,
      body: <PhonesBlock />,
    },
    ...(shoots
      ? [{ id: "gear" as const, label: "Gear", why: "Cameras, lenses and lights.", optional: true, summary: gearCount ? `${gearCount} ${gearCount === 1 ? "item" : "items"}` : null, body: <GearBlock /> }]
      : []),
    {
      id: "courses",
      label: "Courses",
      why: "If you also teach, list what you teach.",
      optional: true,
      summary: p.teaches ? (courses ? `${courses} ${courses === 1 ? "course" : "courses"}` : "You teach") : null,
      body: <TeachBlock />,
    },
    ...(extrasFor(p.crafts).length
      ? [{ id: "more" as const, label: "More details", why: "Small things that answer a customer's questions.", optional: true, summary: extras ? `${extras} added` : null, body: <ExtrasBlock /> }]
      : []),
    {
      id: "links",
      label: "Links",
      why: "Where else customers can see your work.",
      optional: true,
      summary: links.length ? links.join(", ") : null,
      body: <LinksBlock />,
    },
  ];

  const open = groups.find((g) => g.id === group) ?? null;
  const shown = open ?? groups[0]!;
  const blocker = p.business.trim().length < 2 ? "Add your business or display name to save." : p.crafts.length === 0 ? "Choose what kind of work you do to save." : "";

  const choose = (id: GroupId | null) => {
    moveFocus.current = true;
    setGroup(id);
    window.history.pushState(null, "", id ? `#${id}` : window.location.pathname);
  };

  async function save() {
    setBusy(true);
    setError("");
    const res = await saveProfileAction({ profile: p, services, styles });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSaved(now);
    setToast("Saved. Your page is updated.");
    router.refresh();
  }

  function discard() {
    const [profile, was, style] = JSON.parse(saved) as [Profile, string[], string[]];
    setP(profile);
    setServices(was);
    setStyles(style);
    setError("");
  }

  return (
    <StudioContext.Provider value={ctx}>
      <div className="sp" data-view={open ? "group" : "index"}>
        <header className="sx-head sp-head">
          <div>
            <h1>Your details</h1>
            <p>What customers read on your page. Pick a part, change it and save.</p>
          </div>
        </header>

        <div className="sp-layout">
          <nav className="sx-card sp-index" aria-label="Parts of your details">
            <ul>
              {groups.map((g) => (
                <li key={g.id}>
                  <button type="button" aria-current={shown.id === g.id ? "true" : undefined} onClick={() => choose(g.id)}>
                    <i className="sp-tick" data-done={g.summary ? "" : undefined} aria-hidden="true" />
                    <span>
                      <b>{g.label}</b>
                      <small>{g.summary ?? (g.optional ? "Optional" : "Not added yet")}</small>
                    </span>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <section className="sx-card cs-panel sp-panel" aria-labelledby="sp-title">
            <button type="button" className="sx-back sp-all" onClick={() => choose(null)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
              All details
            </button>
            <h2 id="sp-title" ref={title} tabIndex={-1}>
              {shown.label}
            </h2>
            <p className="sp-why">{shown.why}</p>
            <div className="sp-body" key={shown.id}>
              {shown.body}
            </div>
            <div className="sp-save" data-dirty={dirty || undefined}>
              {error ? (
                <p role="alert" className="sp-error">
                  {error}
                </p>
              ) : (
                <p>{blocker || (dirty ? "Not saved yet" : "Everything is saved")}</p>
              )}
              {dirty ? (
                <button type="button" className="sx-btn sx-quiet" onClick={discard} disabled={busy}>
                  Discard
                </button>
              ) : null}
              <button type="button" className="sx-btn sx-primary" onClick={save} disabled={!dirty || busy || !!blocker}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </section>
        </div>

        <div className="mp-toast-spot" role="status">
          {toast ? (
            <div className="mp-toast">
              <span>{toast}</span>
            </div>
          ) : null}
        </div>
      </div>
    </StudioContext.Provider>
  );
}
