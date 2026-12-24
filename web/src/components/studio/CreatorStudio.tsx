"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  BLANK,
  NEXT,
  PACKAGE_FIELDS,
  REASONS,
  SAMPLE,
  TONES,
  albumCategoriesFor,
  headline,
  kindOf,
  type Album,
  type CreatorType,
  type Enquiry,
  type FieldDef,
  type Pack,
  type Profile,
  type Status,
} from "@/config/creator-studio";
import { looksLikePhone, mobile10, parseAmount } from "@/lib/studio-parse";
import { StudioPreview, type PreviewData } from "./StudioPreview";
import { StudioSetup } from "./StudioSetup";
import {
  AboutBlock,
  ExtrasBlock,
  GearBlock,
  LinksBlock,
  NamesBlock,
  OfferBlock,
  PhonesBlock,
  PriceBlock,
  ServicesBlock,
  TeachBlock,
  WhereBlock,
} from "./studio-blocks";
import { StudioContext } from "./studio-context";
import { Field, Ico, Switch } from "./studio-fields";

type SectionId =
  | "overview"
  | "profile"
  | "services"
  | "portfolio"
  | "packages"
  | "availability"
  | "enquiries"
  | "reviews"
  | "trust";
type Status4 = "draft" | "confirm" | "review" | "approved";

const NAV: { id: SectionId; label: string; path: string }[] = [
  { id: "overview", label: "Overview", path: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { id: "profile", label: "Profile", path: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" },
  { id: "services", label: "Services", path: "M4 7h16M4 12h16M4 17h10" },
  { id: "portfolio", label: "Portfolio", path: "M3 6h18v13H3zM3 15l5-5 4 4 3-3 6 6M8 9.5h.01" },
  { id: "packages", label: "Packages", path: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8" },
  { id: "availability", label: "Availability", path: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { id: "enquiries", label: "Enquiries", path: "M4 5h16v11H8l-4 4z" },
  { id: "reviews", label: "Reviews", path: "M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z" },
  { id: "trust", label: "Trust and rules", path: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" },
];

const uid = () => Math.random().toString(36).slice(2, 8);
const digits = (v: string) => v.replace(/\D/g, "");

export function CreatorStudio({ year }: { year: number }) {
  const [phase, setPhase] = useState<"setup" | "studio">("setup");
  const [team, setTeam] = useState(false);
  const [section, setSection] = useState<SectionId>("overview");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [phone, setPhone] = useState(true);
  const [p, setP] = useState<Profile>({ ...BLANK });
  const [services, setServices] = useState<string[]>([]);
  const [styles, setStyles] = useState<string[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [videos, setVideos] = useState<string[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [available, setAvailable] = useState(true);
  const [busy, setBusy] = useState<string[]>(["2026-12-26", "2026-12-27", "2027-01-14"]);
  const [enq, setEnq] = useState<Enquiry[]>(SAMPLE.enquiries);
  const [openEnq, setOpenEnq] = useState<string>("e1");
  const [ownership, setOwnership] = useState(false);
  const [terms, setTerms] = useState(false);
  const [status, setStatus] = useState<Status4>("draft");
  const [photoSet, setPhotoSet] = useState(false);
  const [coverSet, setCoverSet] = useState(false);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const kind: CreatorType = kindOf(p.crafts);
  const totalPhotos = albums.reduce((n, a) => n + a.photos, 0);

  const useSample = () => {
    setP({ ...SAMPLE.profile });
    setServices(SAMPLE.services);
    setStyles(SAMPLE.styles);
    setAlbums(SAMPLE.albums);
    setVideos(SAMPLE.videos);
    setPhotoSet(true);
    setCoverSet(true);
  };
  const restart = () => {
    setP({ ...BLANK });
    setServices([]);
    setStyles([]);
    setAlbums([]);
    setVideos([]);
    setPacks([]);
    setPhotoSet(false);
    setCoverSet(false);
    setOwnership(false);
    setTerms(false);
    setStatus("draft");
    setPhase("setup");
  };

  // The checklist. "need" items must be done before the page can be sent for review.
  const checks = useMemo(
    () => [
      { id: "photo", label: "Profile photo or logo", done: photoSet, section: "profile" as SectionId, need: true },
      { id: "name", label: "Business name and contact person", done: !!p.business.trim() && !!p.owner.trim() && !looksLikePhone(p.owner), section: "profile" as SectionId, need: true },
      { id: "phone", label: "A mobile number to reach you", done: !!mobile10(p.phones[0]?.number ?? ""), section: "profile" as SectionId, need: true },
      { id: "where", label: "Where you are based and work", done: p.bases.length > 0 && p.areas.length > 0, section: "profile" as SectionId, need: true },
      { id: "services", label: "What you shoot or do", done: services.length > 0, section: "services" as SectionId, need: true },
      { id: "price", label: "Starting price, or quote for each job", done: p.quoteOnly || parseAmount(p.price) !== null, section: "profile" as SectionId, need: true },
      { id: "photos", label: "10 or more best photos", done: totalPhotos >= 10, section: "portfolio" as SectionId, need: false },
      { id: "videos", label: "2 or 3 video links", done: videos.filter(Boolean).length >= 2, section: "portfolio" as SectionId, need: false },
      { id: "exp", label: "Working since, and team size", done: !!p.since && !!p.team, section: "profile" as SectionId, need: false },
      { id: "about", label: "A few words about you", done: !!(p.about.en.trim() || p.about.mr.trim()), section: "profile" as SectionId, need: false },
      { id: "social", label: "Instagram, Facebook or YouTube", done: !!p.instagram || !!p.youtube || !!p.facebook, section: "profile" as SectionId, need: false },
      { id: "consent", label: "Permission ticked on every album", done: albums.every((a) => a.consent), section: "portfolio" as SectionId, need: true },
      { id: "own", label: "Ownership and display consent, terms accepted", done: ownership && terms, section: "trust" as SectionId, need: true },
    ],
    [photoSet, p, services, totalPhotos, videos, albums, ownership, terms],
  );
  const done = checks.filter((c) => c.done).length;
  const pct = Math.round((done / checks.length) * 100);
  const ready = checks.filter((c) => c.need).every((c) => c.done);

  const pv: PreviewData = { p, services, styles, albums, videos, packs, available, verified: false, live: status === "approved", photoSet, coverSet, year };
  const newCount = enq.filter((e) => e.status === "New enquiry").length;

  const ctx = { year, p, set, services, setServices, styles, setStyles, albums, setAlbums, photoSet, setPhotoSet, coverSet, setCoverSet };

  return (
    <StudioContext.Provider value={ctx}>
      <div className="cs" data-preview={previewOpen ? "open" : undefined} data-phase={phase}>
        <div className="cs-topwrap">
        <header className="cs-top">
          <div className="cs-brand">
            <b>Creator Studio</b>
            <span>{p.business || "Your business"}</span>
          </div>
          <div className="cs-who" role="group" aria-label="Who is entering this">
            <button type="button" aria-pressed={!team} onClick={() => setTeam(false)}>Creator</button>
            <button type="button" aria-pressed={team} onClick={() => setTeam(true)}>FrameSetu team</button>
          </div>
          <div className="cs-state" data-s={status}>
            <i aria-hidden="true" />
            {status === "draft" ? "Draft" : status === "confirm" ? "Waiting for creator" : status === "review" ? "In review" : "Live"}
          </div>
          <button type="button" className="cs-prev-btn" onClick={() => setPreviewOpen((v) => !v)}>
            <Ico d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" size={18} />
            {previewOpen ? "Back to editing" : "Live preview"}
          </button>
        </header>

        {team ? (
          <p className="cs-team" role="note">
            <b>Entering for a creator.</b> You are the FrameSetu team, filling this page from what the creator told you. They will see everything and confirm it before it goes for review.
          </p>
        ) : null}
        </div>

        {phase === "studio" ? (
          <nav className="cs-nav" aria-label="Creator Studio">
            {NAV.map((n) => (
              <button key={n.id} type="button" aria-current={section === n.id ? "page" : undefined} onClick={() => { setSection(n.id); setPreviewOpen(false); }}>
                <Ico d={n.path} />
                <span>{n.label}</span>
                {n.id === "enquiries" && newCount > 0 ? <em>{newCount}</em> : null}
              </button>
            ))}
            <div className="cs-ring" aria-label={`Profile ${pct} percent complete`}>
              <svg viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="15.5" />
                <circle cx="18" cy="18" r="15.5" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} />
              </svg>
              <b>{pct}%</b>
              <span>Profile complete</span>
            </div>
          </nav>
        ) : null}

        <main className="cs-main" id="cs-main">
          {phase === "setup" ? (
            <StudioSetup team={team} onSample={useSample} onDone={() => { setPhase("studio"); setSection("overview"); setPreviewOpen(false); }} />
          ) : null}

          {phase === "studio" && section === "overview" && (
            <Overview
              p={p}
              team={team}
              checks={checks}
              pct={pct}
              ready={ready}
              status={status}
              setStatus={setStatus}
              go={setSection}
              enq={enq}
              available={available}
              restart={restart}
            />
          )}

          {phase === "studio" && section === "profile" && (
            <Panel title="Your profile" lead="This is the top of your public page. Customers see it first.">
              <div className="cs-block cs-top0"><h3>What you do</h3><OfferBlock /></div>
              <div className="cs-block"><h3>Names</h3><NamesBlock /></div>
              <div className="cs-photos">
                <button type="button" className="cs-up cs-up-cover" aria-pressed={coverSet} onClick={() => setCoverSet(!coverSet)}>
                  <Ico d="M12 16V5m0 0l-4 4m4-4l4 4M4 19h16" /> {coverSet ? "Cover picture added. Tap to remove." : "Add a cover picture"}
                </button>
                <button type="button" className="cs-up cs-up-av" onClick={() => setPhotoSet(!photoSet)} aria-pressed={photoSet}>
                  {photoSet ? <b>{(p.business || "?").slice(0, 2).toUpperCase()}</b> : <Ico d="M12 5v14M5 12h14" />}
                  <span>{photoSet ? "Change photo" : "Add photo or logo"}</span>
                </button>
              </div>
              <div className="cs-block cs-gapt"><h3>Contact numbers</h3><PhonesBlock /></div>
              <WhereBlock />
              <PriceBlock />
              <AboutBlock />
              <GearBlock />
              <TeachBlock />
              <ExtrasBlock />
              <div className="cs-block"><h3>Links</h3><LinksBlock /></div>
            </Panel>
          )}

          {phase === "studio" && section === "services" && (
            <Panel title="Services and style" lead="Choose only what you really do. Nothing is chosen for you.">
              <ServicesBlock />
              <p className="cs-note">{services.length} chosen. Customers can find you by these.</p>
            </Panel>
          )}

          {phase === "studio" && section === "portfolio" && (
            <Portfolio cats={albumCategoriesFor(p.crafts)} albums={albums} setAlbums={setAlbums} videos={videos} setVideos={setVideos} total={totalPhotos} />
          )}

          {phase === "studio" && section === "packages" && <Packages type={kind} packs={packs} setPacks={setPacks} />}

          {phase === "studio" && section === "availability" && (
            <Panel title="Availability" lead="Tell customers if you can take new work. A full calendar comes in a later stage.">
              <div className="cs-avail">
                <button type="button" aria-pressed={available} onClick={() => setAvailable(true)}>
                  <i aria-hidden="true" />
                  <b>Available</b>
                  <span>Customers can send you enquiries.</span>
                </button>
                <button type="button" aria-pressed={!available} onClick={() => setAvailable(false)}>
                  <i aria-hidden="true" />
                  <b>Temporarily unavailable</b>
                  <span>Your page stays up. The enquiry button is paused.</span>
                </button>
              </div>
              <Calendar busy={busy} setBusy={setBusy} />
            </Panel>
          )}

          {phase === "studio" && section === "enquiries" && <Enquiries enq={enq} setEnq={setEnq} open={openEnq} setOpen={setOpenEnq} />}

          {phase === "studio" && section === "reviews" && (
            <Panel title="Reviews" lead="Reviews come only from real customers and are checked by the FrameSetu team before they show.">
              <div className="cs-empty">
                <Ico d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z" size={30} />
                <b>No reviews yet</b>
                <p>After a job is marked completed, the customer is invited to review it. You cannot edit or hide reviews, and you can ask the team to look at an unfair one.</p>
                <small>Planned for a later stage.</small>
              </div>
            </Panel>
          )}

          {phase === "studio" && section === "trust" && (
            <Panel title="Trust and rules" lead="Approval and verification are two different things.">
              <ol className="cs-steps">
                <li data-on={status !== "draft" ? "" : undefined}><b>1. Submitted</b><span>You send your profile for checking.</span></li>
                <li data-on={status === "approved" ? "" : undefined}><b>2. Approved</b><span>The team checks your content. Your page goes live.</span></li>
                <li><b>3. Verified</b><span>A badge given only after the team checks your identity and work. Signing up never gives it.</span></li>
              </ol>
              <div className="cs-block">
                <h3>Your confirmations</h3>
                <label className="cs-chk"><input type="checkbox" checked={ownership} onChange={(e) => setOwnership(e.target.checked)} /><span>The photos and videos are my own work, or I have the right to use them.</span></label>
                <label className="cs-chk"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>FrameSetu may show my profile and work on the platform. I accept the Terms.</span></label>
                {team ? <p className="cs-note">The creator must tick these themselves when they confirm. The team cannot tick them for them.</p> : null}
                <p className="cs-note">Each album also needs permission from the people in the photos, and from a parent for children. The final wording is for a lawyer to confirm.</p>
              </div>
              <div className="cs-block">
                <h3>Rules for what you upload</h3>
                <ul className="cs-rules">
                  <li>No pictures taken from other people or websites, and no watermarked samples.</li>
                  <li>Before and after pictures: same light, same angle, no filters that mislead.</li>
                  <li>You can remove or change your content at any time.</li>
                </ul>
              </div>
            </Panel>
          )}
        </main>

        <aside className="cs-side" aria-label="Live preview">
          <div className="cs-side-top">
            <b>How customers see you</b>
            <div className="cs-dev" role="group" aria-label="Preview size">
              <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Phone</button>
              <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Computer</button>
            </div>
          </div>
          <div className="cs-frame" data-phone={phone ? "" : undefined}>
            <div className="cs-frame-in" data-lenis-prevent="">
              <StudioPreview d={pv} phone={phone} />
            </div>
          </div>
          <p className="cs-url">framesetu.in/creator/{(p.business || "your-name").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}</p>
        </aside>
      </div>
    </StudioContext.Provider>
  );
}

function Panel({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  return (
    <section className="cs-panel">
      <h2>{title}</h2>
      <p className="cs-lead">{lead}</p>
      {children}
    </section>
  );
}

function GenericField({ f, value, onChange }: { f: FieldDef; value: string | boolean | undefined; onChange: (v: string | boolean) => void }) {
  if (f.kind === "toggle") return <Switch on={value === true} onChange={onChange} label={f.label} />;
  if (f.kind === "choice")
    return (
      <Field label={f.label}>
        <select value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose</option>
          {f.options?.map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
    );
  return <Field label={f.label}><input value={(value as string) ?? ""} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} /></Field>;
}

function Overview({ p, team, checks, pct, ready, status, setStatus, go, enq, available, restart }: {
  p: Profile;
  team: boolean;
  checks: { id: string; label: string; done: boolean; section: SectionId; need: boolean }[];
  pct: number;
  ready: boolean;
  status: Status4;
  setStatus: (s: Status4) => void;
  go: (s: SectionId) => void;
  enq: Enquiry[];
  available: boolean;
  restart: () => void;
}) {
  const open = enq.filter((e) => !["Completed", "Cancelled", "Lost"].includes(e.status));
  const first = (p.owner || "").split(" ")[0];
  const title = status === "draft" ? "Your page is not live yet" : status === "confirm" ? "Waiting for the creator to confirm" : status === "review" ? "Your page is with the FrameSetu team" : "Your page is live";
  const text =
    status === "draft"
      ? ready
        ? team ? "Everything required is filled in. Send it to the creator to check and confirm." : "Everything required is done. Send it for checking."
        : "Finish the items marked Required first."
      : status === "confirm"
        ? "The creator reads their page, ticks the permission boxes and sends it for review."
        : status === "review"
          ? "We check your content and permissions. Usually a few days. You can keep editing."
          : available ? "Customers can see you and send enquiries." : "Your page is live, with enquiries paused.";
  return (
    <section className="cs-panel">
      <h2>{first ? `Hello, ${first}` : "Hello"}</h2>
      <p className="cs-lead">
        {headline(p.crafts)}
        {p.bases.length ? ` · ${p.bases.join(" and ")}` : ""}. Everything about how customers find and enquire is managed here.
      </p>

      <div className="cs-hero" data-s={status}>
        <div>
          <b>{title}</b>
          <p>{text}</p>
        </div>
        {status === "draft" ? (
          <button type="button" className="cs-go" disabled={!ready} onClick={() => setStatus(team ? "confirm" : "review")}>
            {team ? "Send to creator to confirm" : "Send for review"}
          </button>
        ) : null}
        {status === "confirm" ? <button type="button" className="cs-go cs-go-ghost" onClick={() => setStatus("review")}>Preview: creator confirms</button> : null}
        {status === "review" ? <button type="button" className="cs-go cs-go-ghost" onClick={() => setStatus("approved")}>Preview: approve</button> : null}
      </div>

      <div className="cs-stats">
        <div><b>128</b><span>Profile views this month</span></div>
        <div><b>{open.length}</b><span>Open enquiries</span></div>
        <div><b>2h</b><span>Your usual reply time</span></div>
      </div>
      <p className="cs-note">Views show interest, not bookings. Your real progress is enquiries answered and jobs completed.</p>

      <div className="cs-block">
        <h3>Finish your profile ({pct}%)</h3>
        <ul className="cs-check">
          {checks.map((c) => (
            <li key={c.id} data-done={c.done ? "" : undefined}>
              <span aria-hidden="true">{c.done ? "✓" : ""}</span>
              <button type="button" onClick={() => go(c.section)}>{c.label}</button>
              {c.need ? <em>Required</em> : <em className="cs-opt">Recommended</em>}
            </li>
          ))}
        </ul>
      </div>
      <button type="button" className="cs-link cs-restart" onClick={restart}>See the first-time setup again</button>
    </section>
  );
}

function Portfolio({ cats, albums, setAlbums, videos, setVideos, total }: {
  cats: string[]; albums: Album[]; setAlbums: (a: Album[]) => void; videos: string[]; setVideos: (v: string[]) => void; total: number;
}) {
  const upd = (id: string, patch: Partial<Album>) => setAlbums(albums.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= albums.length) return;
    const c = [...albums];
    [c[i], c[j]] = [c[j]!, c[i]!];
    setAlbums(c);
  };
  return (
    <Panel title="Portfolio" lead="Albums of your best work. We suggest 10 to 20 photos and 2 or 3 video links to start.">
      <p className="cs-note">{total} photos in {albums.length} albums.</p>
      <div className="cs-albums">
        {albums.map((a, i) => {
          const t = TONES[a.tone % TONES.length]!;
          return (
            <article key={a.id} className="cs-album" data-warn={a.consent ? undefined : ""}>
              <div className="cs-album-tiles" style={{ "--a": t[0], "--b": t[1] } as CSSProperties}>
                {Array.from({ length: Math.min(a.photos, 4) }, (_, k) => <i key={k} />)}
                <button type="button" onClick={() => upd(a.id, { photos: a.photos + 1 })}>+ Add photos</button>
              </div>
              <div className="cs-album-body">
                <input aria-label="Album name" value={a.name} onChange={(e) => upd(a.id, { name: e.target.value })} />
                <div className="cs-row">
                  <select aria-label="Category" value={a.category} onChange={(e) => upd(a.id, { category: e.target.value })}>
                    {cats.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <input aria-label="Place" placeholder="Place (optional)" value={a.place} onChange={(e) => upd(a.id, { place: e.target.value })} />
                  <input aria-label="Month" type="month" value={a.month} onChange={(e) => upd(a.id, { month: e.target.value })} />
                </div>
                <label className="cs-chk"><input type="checkbox" checked={a.consent} onChange={(e) => upd(a.id, { consent: e.target.checked })} /><span>I have permission to show the people in these photos.</span></label>
                {!a.consent ? <p className="cs-warn">Hidden from customers until you tick this.</p> : null}
                <div className="cs-row cs-actions">
                  <Switch on={a.featured} onChange={(v) => upd(a.id, { featured: v })} label="Featured" />
                  <span className="cs-sp" />
                  <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                  <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === albums.length - 1}>↓</button>
                  <button type="button" className="cs-del" onClick={() => setAlbums(albums.filter((x) => x.id !== a.id))}>Delete</button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <button type="button" className="cs-add" onClick={() => setAlbums([...albums, { id: uid(), name: "New album", category: cats[0] ?? "Wedding", place: "", month: "", featured: false, consent: false, photos: 0, tone: albums.length }])}>+ New album</button>

      <div className="cs-block">
        <h3>Video links</h3>
        <p className="cs-note">YouTube or Instagram links for now. Uploading videos directly comes later.</p>
        {videos.map((v, i) => (
          <div key={i} className="cs-row">
            <input aria-label={`Video link ${i + 1}`} value={v} onChange={(e) => setVideos(videos.map((x, k) => (k === i ? e.target.value : x)))} />
            <button type="button" className="cs-del" onClick={() => setVideos(videos.filter((_, k) => k !== i))}>Remove</button>
          </div>
        ))}
        <button type="button" className="cs-add" onClick={() => setVideos([...videos, ""])}>+ Add a link</button>
      </div>
    </Panel>
  );
}

function Packages({ type, packs, setPacks }: { type: CreatorType; packs: Pack[]; setPacks: (p: Pack[]) => void }) {
  const upd = (id: string, patch: Partial<Pack>) => setPacks(packs.map((k) => (k.id === id ? { ...k, ...patch } : k)));
  return (
    <Panel title="Packages and prices" lead="Offer simple packages. Prices are yours to set, or say Contact for a quote.">
      {packs.length === 0 ? (
        <p className="cs-note cs-top0">Packages are optional. Your starting price is already shown on your page. Add packages later, when you are ready.</p>
      ) : null}
      <div className="cs-packs">
        {packs.map((k) => (
          <article key={k.id} className="cs-pack" data-off={k.enabled ? undefined : ""}>
            <div className="cs-row">
              <input aria-label="Package name" value={k.name} onChange={(e) => upd(k.id, { name: e.target.value })} />
              <Switch on={k.enabled} onChange={(v) => upd(k.id, { enabled: v })} label={k.enabled ? "Showing" : "Paused"} />
            </div>
            <div className="cs-price">
              <label className="cs-in-pre"><span>Rs</span><input inputMode="numeric" aria-label="Price" disabled={k.quote} value={k.price} onChange={(e) => upd(k.id, { price: digits(e.target.value) })} /></label>
              <Switch on={k.quote} onChange={(v) => upd(k.id, { quote: v })} label="Contact for quote" />
            </div>
            <div className="cs-grid">
              {PACKAGE_FIELDS[type].map((f) => (
                <GenericField key={f.id} f={f} value={k.values[f.id]} onChange={(v) => upd(k.id, { values: { ...k.values, [f.id]: v } })} />
              ))}
            </div>
            <Field label="Terms" hint="Advance, cancellation, overtime."><textarea rows={2} value={k.terms} onChange={(e) => upd(k.id, { terms: e.target.value })} /></Field>
            <button type="button" className="cs-del" onClick={() => setPacks(packs.filter((x) => x.id !== k.id))}>Delete package</button>
          </article>
        ))}
      </div>
      <button type="button" className="cs-add" onClick={() => setPacks([...packs, { id: uid(), name: "New package", price: "", quote: false, enabled: true, terms: "", values: {} }])}>+ New package</button>
    </Panel>
  );
}

function Calendar({ busy, setBusy }: { busy: string[]; setBusy: (b: string[]) => void }) {
  const [m, setM] = useState({ y: 2026, mo: 11 });
  const first = new Date(m.y, m.mo, 1);
  const days = new Date(m.y, m.mo + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const key = (d: number) => `${m.y}-${String(m.mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const go = (d: number) => setM((x) => { const n = new Date(x.y, x.mo + d, 1); return { y: n.getFullYear(), mo: n.getMonth() }; });
  return (
    <div className="cs-cal">
      <div className="cs-cal-top">
        <button type="button" aria-label="Previous month" onClick={() => go(-1)}>‹</button>
        <b>{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
        <button type="button" aria-label="Next month" onClick={() => go(1)}>›</button>
      </div>
      <div className="cs-cal-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="cs-cal-h">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const k = key(i + 1);
          const on = busy.includes(k);
          return <button key={k} type="button" aria-pressed={on} onClick={() => setBusy(on ? busy.filter((x) => x !== k) : [...busy, k])}>{i + 1}</button>;
        })}
      </div>
      <p className="cs-note">Tap a day to mark it busy. Busy days show as booked on your page when the calendar goes live.</p>
    </div>
  );
}

function Enquiries({ enq, setEnq, open, setOpen }: { enq: Enquiry[]; setEnq: (e: Enquiry[]) => void; open: string; setOpen: (id: string) => void }) {
  const cur = enq.find((e) => e.id === open) ?? enq[0];
  const [pending, setPending] = useState<Status | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const apply = (id: string, to: Status, extra: Partial<Enquiry> = {}) => {
    setEnq(enq.map((e) => (e.id === id ? { ...e, status: to, ...extra } : e)));
    setPending(null);
    setAmount("");
    setReason("");
  };
  return (
    <Panel title="Enquiries" lead="Customers who chose you. Their number is visible to you at once. Reply yourself: FrameSetu does not handle money or promises.">
      <div className="cs-enq">
        <ul className="cs-enq-list">
          {enq.map((e) => (
            <li key={e.id}>
              <button type="button" aria-current={cur?.id === e.id ? "true" : undefined} onClick={() => { setOpen(e.id); setPending(null); }}>
                <b>{e.name}</b>
                <span>{e.service}</span>
                <small>{e.sent}</small>
                <em data-s={e.status === "New enquiry" ? "new" : undefined}>{e.status}</em>
              </button>
            </li>
          ))}
        </ul>
        {cur ? (
          <div className="cs-enq-view">
            <h3>{cur.name}</h3>
            <dl className="pv-facts">
              <dt>Wants</dt><dd>{cur.service}</dd>
              <dt>Event</dt><dd>{cur.date} · {cur.place}</dd>
              <dt>Budget</dt><dd>{cur.budget}</dd>
              <dt>Call</dt><dd>{cur.phone}</dd>
              {cur.amount ? (<><dt>Amount</dt><dd>Rs {cur.amount}</dd></>) : null}
              {cur.reason ? (<><dt>Reason</dt><dd>{cur.reason}</dd></>) : null}
            </dl>
            <p className="cs-quote">“{cur.note}”</p>
            <div className="cs-block">
              <h3>Move this enquiry to</h3>
              {NEXT[cur.status].length === 0 ? <p className="cs-note">This enquiry is {cur.status.toLowerCase()}. Nothing more to do.</p> : (
                <div className="cs-moves">
                  {NEXT[cur.status].map((s) => (
                    <button key={s} type="button" aria-pressed={pending === s} onClick={() => (s === "Booking confirmed" || s === "Lost" || s === "Cancelled" ? setPending(s) : apply(cur.id, s))}>{s}</button>
                  ))}
                </div>
              )}
              {pending === "Booking confirmed" ? (
                <div className="cs-need">
                  <Field label="Final amount agreed (Rs)"><input inputMode="numeric" value={amount} onChange={(e) => setAmount(digits(e.target.value))} /></Field>
                  <p className="cs-note">The event date {cur.date} is kept. The customer is asked to confirm this booking.</p>
                  <button type="button" className="cs-go" disabled={!amount} onClick={() => apply(cur.id, "Booking confirmed", { amount: Number(amount).toLocaleString("en-IN") })}>Confirm booking</button>
                </div>
              ) : null}
              {pending === "Lost" || pending === "Cancelled" ? (
                <div className="cs-need">
                  <Field label="Why?"><select value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose a reason</option>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
                  <button type="button" className="cs-go" disabled={!reason} onClick={() => apply(cur.id, pending, { reason })}>Save</button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
