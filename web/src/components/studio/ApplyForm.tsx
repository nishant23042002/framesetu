"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { submitApplicationAction } from "@/app/[lang]/(site)/join/actions";
import { BLANK, SAMPLE, groupAreas, headline, type Profile } from "@/config/creator-studio";
import { announceSessionChange } from "@/lib/auth/use-session";
import {
  BUSINESS_TYPES,
  BUSINESS_TYPE_LABEL,
  DELIVERY_LABEL,
  DELIVERY_MODES,
  ID_TYPES,
  ID_TYPE_LABEL,
  NO_PROOF,
  hasPublicWork,
  isPublicLink,
  looksLikeAadhaar,
  submissionSchema,
  type BusinessType,
  type DeliveryMode,
  type IdType,
  type Proof,
} from "@/lib/creators/application";
import { APPLICATION_STEPS, stepLabel, type SectionFeedback } from "@/lib/creators/review";
import { parseAmount, rupees, mobile10, looksLikePhone } from "@/lib/studio-parse";
import type { ApplyLabels } from "./apply-labels";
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
import "@/styles/apply.css";

export type ApplyInitial = {
  name: string;
  phone: string;
  email: string;
  /** A saved application: when the team asked for changes, or to fill in a new one after a decision. */
  saved?: {
    profile: Profile;
    services: string[];
    styles: string[];
    workLinks: string[];
    note: string;
    type?: BusinessType;
    deliveryModes?: DeliveryMode[];
    studioAddress?: string;
    proof?: Proof;
  } | null;
};

/** Everything that is remembered on this device while the form is unfinished. The consents never are. */
type Answers = {
  p: Profile;
  services: string[];
  styles: string[];
  links: string[];
  note: string;
  type: BusinessType | "";
  deliveryModes: DeliveryMode[];
  studioAddress: string;
  idType: IdType | "";
  idLast4: string;
  businessRef: string;
};

export const draftKey = (userId: string) => `framesetu:apply:${userId}`;

function startingAnswers(initial: ApplyInitial): Answers {
  const saved = initial.saved;
  const proof = saved?.proof ?? NO_PROOF;
  return {
    p: saved
      ? { ...BLANK, ...saved.profile }
      : {
          ...BLANK,
          owner: looksLikePhone(initial.name) ? "" : initial.name,
          email: initial.email,
          phones: [{ number: initial.phone, call: true, whatsapp: true }],
        },
    services: saved?.services ?? [],
    styles: saved?.styles ?? [],
    links: saved?.workLinks?.length ? saved.workLinks : ["", ""],
    note: saved?.note ?? "",
    type: saved?.type ?? "",
    deliveryModes: saved?.deliveryModes ?? [],
    studioAddress: saved?.studioAddress ?? "",
    idType: proof.idType,
    idLast4: proof.idLast4,
    businessRef: proof.businessRef,
  };
}

/** Which step holds the answer a message is about. */
function stepFor(path: readonly PropertyKey[]): string {
  const [a, b] = path.map(String);
  if (a === "profile") {
    if (b === "crafts" || b === "business" || b === "owner") return "you";
    if (b === "phones" || b === "email") return "reach";
    if (b === "bases" || b === "areas") return "where";
    if (b === "price" || b === "since") return "price";
    return "about";
  }
  if (a === "type") return "you";
  if (a === "deliveryModes" || a === "studioAddress") return "where";
  if (a === "services" || a === "styles") return "what";
  if (a === "workLinks" || a === "note") return "work";
  if (a === "proof") return "proof";
  return "send";
}

/**
 * The Join as a Creator application. It is the Creator Studio's first-time setup, with the picture step replaced
 * by "links to your work" (photos come after the team has read the application), a step of proof and a final
 * step with the declarations. Sending it creates a creator_applications row for the team to check. Unfinished
 * answers stay on this device, so switching apps on a phone does not lose them.
 */
export function ApplyForm({
  initial,
  year,
  sample,
  userId,
  version,
  labels,
  feedback,
  decisionNote,
  mode,
}: {
  initial: ApplyInitial;
  year: number;
  sample?: boolean;
  userId: string;
  /** Changes whenever the saved application changes, so an old draft never overrides the team's copy. */
  version: string;
  labels: ApplyLabels;
  feedback: SectionFeedback;
  decisionNote: string | null;
  /** "new" first time, "changes" when the team sent it back, "again" after a decline or a withdrawal. */
  mode: "new" | "changes" | "again";
}) {
  const router = useRouter();
  const [first] = useState(() => startingAnswers(initial));
  const [a, setA] = useState<Answers>(first);
  const [consents, setConsents] = useState({ ownWork: false, display: false, terms: false });
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = draftKey(userId);

  const patch = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    setError(null);
    setA((x) => ({ ...x, [k]: v }));
  };

  // Bring back what was typed last time (after the first render, so the server's page and the browser agree).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(key) ?? "null") as { version: string; step: number; answers: Answers } | null;
        if (saved && saved.version === version && saved.answers?.p) {
          setA((x) => ({ ...x, ...saved.answers, p: { ...BLANK, ...saved.answers.p } }));
          setStep(saved.step || 0);
          setRestored(true);
        }
      } catch {
        // A damaged or blocked store only means starting from the page's own answers.
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [key, version]);

  // Keep it up to date. The last 4 characters of an ID are not kept on the device.
  useEffect(() => {
    if (!ready) return;
    try {
      const answers = { ...a, idLast4: "" };
      if (JSON.stringify(answers) === JSON.stringify({ ...first, idLast4: "" })) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify({ version, step, answers }));
    } catch {
      // Private browsing: the form still works, it just does not remember.
    }
  }, [a, step, ready, key, version, first]);

  // Development only: the dev panel (not part of this page) can fill the form with sample answers, so the form
  // itself is exactly what customers will see.
  useEffect(() => {
    if (!sample) return;
    const fill = () =>
      setA((x) => ({
        ...x,
        p: { ...SAMPLE.profile },
        services: SAMPLE.services,
        styles: SAMPLE.styles,
        links: ["https://instagram.com/sahyadri.frames", ""],
        type: "individual",
        deliveryModes: ["on_location"],
      }));
    window.addEventListener("framesetu:dev-fill", fill);
    return () => window.removeEventListener("framesetu:dev-fill", fill);
  }, [sample]);

  const { p, services, styles, links, note, type, deliveryModes, studioAddress, idType, idLast4, businessRef } = a;
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setError(null);
    setA((x) => ({ ...x, p: { ...x.p, [k]: v } }));
  };
  const ctx = {
    year,
    p,
    set,
    services,
    setServices: (v: string[]) => setA((x) => ({ ...x, services: v })),
    styles,
    setStyles: (v: string[]) => setA((x) => ({ ...x, styles: v })),
    albums: [],
    setAlbums: () => undefined,
    photoSet: false,
    setPhotoSet: () => undefined,
    coverSet: false,
    setCoverSet: () => undefined,
  };

  const cleanLinks = links.map((l) => l.trim()).filter(Boolean);
  const linksValid = cleanLinks.every(isPublicLink);
  const hasWork = hasPublicWork(p, cleanLinks);
  const proofOk =
    Boolean(idType) === Boolean(idLast4) &&
    (!idLast4 || /^[A-Za-z0-9]{4}$/.test(idLast4)) &&
    ![businessRef, note, studioAddress].some(looksLikeAadhaar);
  const declared = consents.ownWork && consents.display && consents.terms;

  const goTo = (id: string) => {
    const i = steps.findIndex((s) => s.id === id);
    if (i >= 0) setStep(i);
  };

  async function send() {
    setError(null);
    const payload = {
      profile: p,
      services,
      styles,
      workLinks: cleanLinks,
      note,
      type: type || undefined,
      deliveryModes,
      studioAddress,
      proof: { idType, idLast4, businessRef },
      consents,
    };
    const checked = submissionSchema.safeParse(payload);
    if (!checked.success) {
      const issue = checked.error.issues[0];
      goTo(stepFor(issue?.path ?? []));
      setError(issue?.message ?? "Some answers are missing.");
      return;
    }
    setBusy(true);
    const res = await submitApplicationAction(checked.data);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setReady(false);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Nothing to clean up if the store is blocked.
    }
    announceSessionChange();
    router.refresh();
    window.scrollTo({ top: 0 });
  }

  const toggleMode = (m: DeliveryMode) => patch("deliveryModes", deliveryModes.includes(m) ? deliveryModes.filter((x) => x !== m) : [...deliveryModes, m]);
  const consent = (k: keyof typeof consents, label: string) => (
    <label className="cs-chk">
      <input type="checkbox" checked={consents[k]} onChange={(e) => setConsents({ ...consents, [k]: e.target.checked })} />
      <span>{label}</span>
    </label>
  );

  const steps: WizardStep[] = [
    {
      id: "you",
      title: "Tell us who you are",
      lead: "This is how customers will know you.",
      ok: () => !!type && p.crafts.length > 0 && p.business.trim().length > 1 && p.owner.trim().length > 1 && !looksLikePhone(p.owner),
      body: (
        <>
          <div className="cs-block cs-top0">
            <h3 id="cs-type">{labels.typeTitle}</h3>
            <div className="cs-types" role="radiogroup" aria-labelledby="cs-type">
              {BUSINESS_TYPES.map((t) => (
                <label key={t}>
                  <input type="radio" name="business-type" checked={type === t} onChange={() => patch("type", t)} />
                  <span>{BUSINESS_TYPE_LABEL[t]}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="cs-block">
            <OfferBlock />
          </div>
          <div className="cs-block">
            <NamesBlock />
          </div>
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
      ok: () => p.bases.length > 0 && p.areas.length > 0 && deliveryModes.length > 0,
      body: (
        <>
          <WhereBlock />
          <div className="cs-block">
            <h3>{labels.deliveryTitle}</h3>
            <p className="cs-note cs-top0">{labels.deliveryHint}</p>
            <div className="cs-chips">
              {DELIVERY_MODES.map((m) => (
                <button key={m} type="button" aria-pressed={deliveryModes.includes(m)} onClick={() => toggleMode(m)}>
                  {DELIVERY_LABEL[m]}
                </button>
              ))}
            </div>
          </div>
          <div className="cs-block">
            <Field label={labels.addressLabel} hint={labels.addressHint}>
              <input value={studioAddress} maxLength={200} autoComplete="street-address" onChange={(e) => patch("studioAddress", e.target.value)} />
            </Field>
          </div>
        </>
      ),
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
          <div className="cs-block">
            <h3>Links</h3>
            <LinksBlock />
          </div>
        </>
      ),
    },
    {
      id: "work",
      title: labels.workTitle,
      lead: labels.workLead,
      ok: () => linksValid && hasWork,
      body: (
        <>
          {links.map((l, i) => (
            <div key={i} className="cs-block cs-top0">
              <Field label={labels.linkLabel.replace("{n}", String(i + 1))} hint={l.trim() && !isPublicLink(l) ? <span className="cs-warn">{labels.linkBad}</span> : undefined}>
                <input value={l} inputMode="url" placeholder="https://" onChange={(e) => patch("links", links.map((x, k) => (k === i ? e.target.value : x)))} />
              </Field>
            </div>
          ))}
          {links.length < 5 ? (
            <button type="button" className="cs-add" onClick={() => patch("links", [...links, ""])}>
              {labels.addLink}
            </button>
          ) : null}
          <p className={hasWork ? "cs-ok" : "cs-note"} role="status">
            {hasWork ? labels.workFound : labels.workRequired}
          </p>
          <div className="cs-block">
            <Field label={labels.noteLabel}>
              <textarea rows={3} maxLength={500} value={note} onChange={(e) => patch("note", e.target.value)} />
            </Field>
          </div>
        </>
      ),
    },
    {
      id: "proof",
      title: labels.proofTitle,
      lead: labels.proofLead,
      optional: true,
      ok: () => proofOk,
      body: (
        <>
          <div className="cs-grid">
            <Field label={labels.idLabel}>
              <select value={idType} onChange={(e) => patch("idType", e.target.value as IdType | "")}>
                <option value="">{labels.idNone}</option>
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ID_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </Field>
            {idType ? (
              <Field label={labels.last4Label}>
                <input value={idLast4} maxLength={4} autoComplete="off" onChange={(e) => patch("idLast4", e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase())} />
              </Field>
            ) : null}
          </div>
          <div className="cs-block">
            <Field label={labels.refLabel}>
              <input value={businessRef} maxLength={80} autoComplete="off" onChange={(e) => patch("businessRef", e.target.value)} />
            </Field>
          </div>
          <p className="cs-note">{labels.proofNever}</p>
        </>
      ),
    },
    {
      id: "send",
      title: "Check and send",
      lead: "Read your answers once more. The FrameSetu team will review them and get back to you.",
      ok: () => declared,
      body: (
        <>
          <dl className="pv-facts cs-review">
            <dt>Business</dt>
            <dd>{p.business}</dd>
            <dt>Kind</dt>
            <dd>{type ? BUSINESS_TYPE_LABEL[type] : "-"}</dd>
            <dt>Contact</dt>
            <dd>{p.owner}</dd>
            <dt>You do</dt>
            <dd>{headline(p.crafts)}</dd>
            <dt>Based in</dt>
            <dd>{p.bases.join(" and ")}</dd>
            <dt>Works in</dt>
            <dd className="pv-areas">
              {groupAreas(p.areas).map((l) => (
                <span key={l}>{l}</span>
              ))}
            </dd>
            <dt>Where</dt>
            <dd>{deliveryModes.map((m) => DELIVERY_LABEL[m]).join(", ")}</dd>
            <dt>Services</dt>
            <dd>{services.join(", ")}</dd>
            <dt>Price</dt>
            <dd>{p.quoteOnly ? "A quote for each job" : `From ${rupees(parseAmount(p.price))} ${p.unit}`}</dd>
          </dl>
          <div className="cs-block">
            {consent("ownWork", labels.declare)}
            {consent("display", labels.display)}
            {consent("terms", labels.terms)}
            <p className="cs-note">{labels.sendNote}</p>
          </div>
        </>
      ),
    },
  ];

  const flagged = APPLICATION_STEPS.filter((s) => feedback[s.id]);

  return (
    <StudioContext.Provider value={ctx}>
      <div className="cs-apply" data-apply-form="">
        {mode !== "new" ? (
          <section className="cs-panel cs-join-status cs-action" data-s={mode === "changes" ? "changes_requested" : "again"}>
            {mode === "changes" ? <p className="cs-eyebrow">{labels.actionEyebrow}</p> : null}
            <h2>{mode === "changes" ? labels.actionTitle : labels.againTitle}</h2>
            {decisionNote ? <blockquote className="cs-quote">{decisionNote}</blockquote> : null}
            {flagged.length > 0 ? (
              <ul className="cs-fixes">
                {flagged.map((s) => (
                  <li key={s.id}>
                    <div>
                      <b>{stepLabel(s.id)}</b>
                      <span>{feedback[s.id]}</span>
                    </div>
                    <button type="button" className="cs-link" onClick={() => goTo(s.id)}>
                      {labels.openStep}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="cs-lead">{mode === "changes" ? labels.actionLead : labels.againLead}</p>
          </section>
        ) : null}
        {restored ? (
          <p className="cs-restored" role="status">
            {labels.restored}
            <button
              type="button"
              className="cs-link"
              onClick={() => {
                setA(first);
                setStep(0);
                setRestored(false);
              }}
            >
              {labels.startOver}
            </button>
          </p>
        ) : null}
        <Wizard
          rail
          eyebrow="Your application"
          steps={steps}
          step={step}
          onStepChange={(i) => {
            setStep(i);
            setError(null);
          }}
          flags={feedback}
          flagLabel={labels.teamAsked}
          doneLabel={mode === "changes" ? labels.resubmit : labels.send}
          busyLabel={labels.sending}
          onDone={send}
          busy={busy}
          error={error}
        />
      </div>
    </StudioContext.Provider>
  );
}
