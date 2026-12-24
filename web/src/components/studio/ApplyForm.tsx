"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { submitApplicationAction } from "@/app/[lang]/(site)/join/actions";
import { BLANK, SAMPLE, groupAreas, headline, type Profile } from "@/config/creator-studio";
import { applicationSchema } from "@/lib/creators/application";
import { parseAmount, rupees, mobile10, looksLikePhone } from "@/lib/studio-parse";
import {
  AboutBlock,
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
import { Field } from "./studio-fields";
import { Wizard, type WizardStep } from "./Wizard";

export type ApplyInitial = {
  name: string;
  phone: string;
  email: string;
  /** A saved application, when the team asked for changes. */
  saved?: {
    profile: Profile;
    services: string[];
    styles: string[];
    workLinks: string[];
    note: string;
  } | null;
};

/**
 * The Join as a Creator application. It is the Creator Studio's first-time setup, with the picture step replaced
 * by "links to your work" (photos come after the team has read the application) and a final step with the
 * consents. Sending it creates a creator_applications row for the admin to review.
 */
export function ApplyForm({ initial, year, sample }: { initial: ApplyInitial; year: number; sample?: boolean }) {
  const router = useRouter();
  const [p, setP] = useState<Profile>(() =>
    initial.saved?.profile ?? {
      ...BLANK,
      owner: looksLikePhone(initial.name) ? "" : initial.name,
      email: initial.email,
      phones: [{ number: initial.phone, call: true, whatsapp: true }],
    },
  );
  const [services, setServices] = useState<string[]>(initial.saved?.services ?? []);
  const [styles, setStyles] = useState<string[]>(initial.saved?.styles ?? []);
  const [links, setLinks] = useState<string[]>(initial.saved?.workLinks?.length ? initial.saved.workLinks : ["", ""]);
  const [note, setNote] = useState(initial.saved?.note ?? "");
  const [consents, setConsents] = useState({ ownWork: false, display: false, terms: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Development only: the dev panel (not part of this page) can fill the form with sample answers, so the form
  // itself is exactly what customers will see.
  useEffect(() => {
    if (!sample) return;
    const fill = () => {
      setP({ ...SAMPLE.profile });
      setServices(SAMPLE.services);
      setStyles(SAMPLE.styles);
    };
    window.addEventListener("framesetu:dev-fill", fill);
    return () => window.removeEventListener("framesetu:dev-fill", fill);
  }, [sample]);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const ctx = {
    year,
    p,
    set,
    services,
    setServices,
    styles,
    setStyles,
    albums: [],
    setAlbums: () => undefined,
    photoSet: false,
    setPhotoSet: () => undefined,
    coverSet: false,
    setCoverSet: () => undefined,
  };
  const cleanLinks = links.map((l) => l.trim()).filter(Boolean);

  async function send() {
    setError(null);
    const payload = { profile: p, services, styles, workLinks: cleanLinks, note, consents };
    const checked = applicationSchema.safeParse(payload);
    if (!checked.success) {
      setError(checked.error.issues[0]?.message ?? "Some answers are missing.");
      return;
    }
    setBusy(true);
    const res = await submitApplicationAction(checked.data);
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error);
  }

  const steps: WizardStep[] = [
    {
      id: "you",
      title: "Tell us who you are",
      lead: "This is how customers will know you.",
      ok: () => p.crafts.length > 0 && p.business.trim().length > 1 && p.owner.trim().length > 1 && !looksLikePhone(p.owner),
      body: (
        <>
          <OfferBlock />
          <div className="cs-block"><NamesBlock /></div>
        </>
      ),
    },
    {
      id: "reach",
      title: "How can we reach you?",
      lead: "The team uses this to talk to you about your application.",
      ok: () => !!mobile10(p.phones[0]?.number ?? ""),
      body: <PhonesBlock />,
    },
    {
      id: "where",
      title: "Where do you work?",
      lead: "Customers search by place, so list everywhere you are happy to go.",
      ok: () => p.bases.length > 0 && p.areas.length > 0,
      body: <WhereBlock />,
    },
    {
      id: "what",
      title: "What do you do?",
      lead: "Choose only what you really offer.",
      ok: () => services.length > 0,
      body: <ServicesBlock />,
    },
    {
      id: "price",
      title: "Price and experience",
      lead: "A starting price helps customers decide. You can change it later.",
      ok: () => p.quoteOnly || parseAmount(p.price) !== null,
      body: <PriceBlock />,
    },
    {
      id: "gear",
      title: "Gear and teaching",
      lead: "Optional. Skip it if it does not apply.",
      optional: true,
      ok: () => true,
      body: (
        <>
          <GearBlock />
          <TeachBlock />
        </>
      ),
    },
    {
      id: "about",
      title: "About you",
      lead: "A few words in your own voice. Marathi is welcome.",
      optional: true,
      ok: () => true,
      body: (
        <>
          <AboutBlock />
          <div className="cs-block"><h3>Links</h3><LinksBlock /></div>
        </>
      ),
    },
    {
      id: "work",
      title: "Show us your work",
      lead: "Send two or three links to your best work, like your Instagram page or a YouTube film. After we read your application we will ask you for your best photos.",
      optional: true,
      ok: () => true,
      body: (
        <>
          {links.map((l, i) => (
            <div key={i} className="cs-block cs-top0">
              <Field label={`Link ${i + 1}`}>
                <input value={l} inputMode="url" placeholder="https://" onChange={(e) => setLinks(links.map((x, k) => (k === i ? e.target.value : x)))} />
              </Field>
            </div>
          ))}
          {links.length < 5 ? (
            <button type="button" className="cs-add" onClick={() => setLinks([...links, ""])}>+ Add another link</button>
          ) : null}
          <div className="cs-block">
            <Field label="Anything you want the team to know (optional)">
              <textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
        </>
      ),
    },
    {
      id: "send",
      title: "Check and send",
      lead: "Read your answers once more. The FrameSetu team will review them and get back to you.",
      ok: () => consents.ownWork && consents.display && consents.terms,
      body: (
        <>
          <dl className="pv-facts cs-review">
            <dt>Business</dt><dd>{p.business}</dd>
            <dt>Contact</dt><dd>{p.owner}</dd>
            <dt>You do</dt><dd>{headline(p.crafts)}</dd>
            <dt>Based in</dt><dd>{p.bases.join(" and ")}</dd>
            <dt>Works in</dt><dd className="pv-areas">{groupAreas(p.areas).map((l) => <span key={l}>{l}</span>)}</dd>
            <dt>Services</dt><dd>{services.join(", ")}</dd>
            <dt>Price</dt><dd>{p.quoteOnly ? "A quote for each job" : `From ${rupees(parseAmount(p.price))} ${p.unit}`}</dd>
          </dl>
          <div className="cs-block">
            <label className="cs-chk"><input type="checkbox" checked={consents.ownWork} onChange={(e) => setConsents({ ...consents, ownWork: e.target.checked })} /><span>The work I share is my own, or I have the right to use it.</span></label>
            <label className="cs-chk"><input type="checkbox" checked={consents.display} onChange={(e) => setConsents({ ...consents, display: e.target.checked })} /><span>FrameSetu may show my profile and work on the platform once it is approved.</span></label>
            <label className="cs-chk"><input type="checkbox" checked={consents.terms} onChange={(e) => setConsents({ ...consents, terms: e.target.checked })} /><span>I accept the Terms and understand that I answer customers myself. FrameSetu does not guarantee any booking or payment.</span></label>
            <p className="cs-note">Sending this does not put you on the website yet. First the team reads it, then you add your photos, then the team approves your page.</p>
          </div>
        </>
      ),
    },
  ];

  return (
    <StudioContext.Provider value={ctx}>
      <div className="cs-apply" data-apply-form="">
        <Wizard
          eyebrow="Your application"
          steps={steps}
          doneLabel="Send my application"
          onDone={send}
          busy={busy}
          error={error}
        />
      </div>
    </StudioContext.Provider>
  );
}
