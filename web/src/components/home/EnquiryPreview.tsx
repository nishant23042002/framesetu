"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowRightIcon,
  BrushIcon,
  CameraIcon,
  CheckCircleIcon,
  FilmIcon,
  ScissorsIcon,
} from "@/components/ui/icons";
import {
  CONTACT_STEP,
  FLOWS,
  type EnquiryField,
  type EnquiryFlow,
  type EnquiryStep,
} from "@/config/enquiry-preview";
import { CONTACT_EVENT, readContact } from "@/lib/contact-memory";
import { useShortlist } from "@/lib/shortlist/store";

type FlowId = EnquiryFlow["id"];
type Answers = Record<string, string | string[]>;

export type EnquiryCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  tabsLabel: string;
  types: Record<FlowId, string>;
  note: string;
  consent: string;
  button: string;
  stepOf: string;
  review: string;
  reviewLead: string;
  back: string;
  next: string;
  reviewBtn: string;
  needMore: string;
  optional: string;
  summary: string;
  summaryEmpty: string;
  recipients: string;
  chooseCreator: string;
  noCreator: string;
  creatorNote: string;
  otherTown: string;
  otherTownPlaceholder: string;
  edit: string;
  startOver: string;
};

const TYPE_ICON: Record<FlowId, (p: React.SVGProps<SVGSVGElement>) => ReactNode> = {
  photography: CameraIcon,
  films: FilmIcon,
  makeup: BrushIcon,
  salon: ScissorsIcon,
};

const asList = (v: string | string[] | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : []);

function isAnswered(f: EnquiryField, answers: Answers): boolean {
  const v = answers[f.id];
  if (f.id === "mobile") return typeof v === "string" && v.replace(/\D/g, "").length === 10;
  if (f.id === "name") return typeof v === "string" && v.trim().length >= 2;
  return Array.isArray(v) ? v.length > 0 : Boolean(v && v.trim());
}

function stepIsDone(step: EnquiryStep, answers: Answers): boolean {
  return step.fields.every((f) => f.optional || isAnswered(f, answers));
}

function show(f: EnquiryField, v: string | string[] | undefined): string {
  if (!v || (Array.isArray(v) && v.length === 0)) return "";
  if (f.kind === "date") {
    const d = new Date(`${v as string}T00:00:00`);
    return Number.isNaN(d.getTime())
      ? ""
      : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }
  if (f.kind === "tel") return `+91 ${(v as string).replace(/\D/g, "")}`;
  return Array.isArray(v) ? v.join(", ") : v;
}

/** Today as yyyy-mm-dd in the visitor's own clock, so past days cannot be picked. */
function today(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * The enquiry preview (How it works): how a visitor asks a creator for a service. They choose what they need,
 * answer a few related questions at a time (what and when, where, budget and needs, who they are), and watch
 * their enquiry take shape on a ticket beside the form, with the creator they shortlisted it is for. The
 * creator then contacts them directly. It is a preview: answers live only in this page and are never saved or
 * sent, and the final button is switched off and says so. Sending enquiries is built in M4a (feature switch
 * `enquiries`).
 */
export function EnquiryPreview({ copy, towns }: { copy: EnquiryCopy; towns: string[] }) {
  const base = useId();
  const [flowId, setFlowId] = useState<FlowId | null>(null);
  const [screen, setScreen] = useState(-1); // -1: choose the service; 0..n-1: the steps; n: review
  const [dir, setDir] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<Answers>({});
  const [otherTown, setOtherTown] = useState(false);
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const shortlist = useShortlist();

  // Someone who signed in has already given a mobile number and maybe an email: fill them in, without
  // overwriting anything they have typed here.
  useEffect(() => {
    const fill = () => {
      const c = readContact();
      if (!c) return;
      setAnswers((a) => ({
        ...a,
        mobile: typeof a.mobile === "string" && a.mobile.trim() ? a.mobile : c.phone,
        email: typeof a.email === "string" && a.email.trim() ? a.email : c.email,
      }));
    };
    const id = window.requestAnimationFrame(fill);
    window.addEventListener(CONTACT_EVENT, fill);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener(CONTACT_EVENT, fill);
    };
  }, []);

  const flow = FLOWS.find((f) => f.id === flowId) ?? null;
  const steps = flow ? [...flow.steps, CONTACT_STEP] : [];
  const reviewAt = steps.length;
  const step = screen >= 0 && screen < reviewAt ? (steps[screen] as EnquiryStep) : null;
  const done = step ? stepIsDone(step, answers) : true;
  const chosen =
    shortlist.find((c) => c.id === creatorId) ?? (shortlist.length === 1 ? shortlist[0] : undefined);

  // After a move, focus goes to the new heading so keyboard and screen-reader users land on the new question.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    const top = root.current?.getBoundingClientRect().top ?? 0;
    if (top < 60) root.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [screen, flowId]);

  const go = (to: number) => {
    moved.current = true;
    setDir(to >= screen ? 1 : -1);
    setScreen(to);
  };
  const clear = () => {
    const c = readContact();
    setAnswers(c ? { mobile: c.phone, email: c.email } : {});
    setOtherTown(false);
    setCreatorId(null);
    setAgreed(false);
  };
  const pick = (id: FlowId) => {
    if (id !== flowId) clear();
    setFlowId(id);
    moved.current = true;
    setDir(1);
    setScreen(0);
  };
  const reset = () => {
    moved.current = true;
    setDir(-1);
    setFlowId(null);
    clear();
    setScreen(-1);
  };
  const set = (id: string, v: string | string[]) => setAnswers((a) => ({ ...a, [id]: v }));
  const toggle = (id: string, option: string) => {
    const now = asList(answers[id]);
    set(id, now.includes(option) ? now.filter((o) => o !== option) : [...now, option]);
  };

  const chip = (
    key: string,
    name: string,
    text: string,
    on: boolean,
    multi: boolean,
    onPick: () => void,
    onClear?: () => void,
  ) => (
    <label key={key} className="eq-chip">
      <input
        type={multi ? "checkbox" : "radio"}
        name={name}
        checked={on}
        onChange={onPick}
        onClick={() => {
          // A second tap on the chosen option clears it, so optional answers can be taken back.
          if (!multi && on) onClear?.();
        }}
      />
      <span>{text}</span>
    </label>
  );

  const renderField = (f: EnquiryField): ReactNode => {
    const id = `${base}-${f.id}`;
    const v = answers[f.id];
    const label = (
      <>
        {f.label}
        {f.optional ? <span className="eq-opt-tag"> · {copy.optional}</span> : null}
      </>
    );
    if (f.kind === "choice" || f.kind === "multi") {
      const multi = f.kind === "multi";
      return (
        <fieldset className="eq-f" key={f.id}>
          <legend>{label}</legend>
          <div className="eq-opts">
            {(f.options ?? []).map((o) =>
              chip(
                o,
                id,
                o,
                multi ? asList(v).includes(o) : v === o,
                multi,
                () => (multi ? toggle(f.id, o) : set(f.id, o)),
                () => set(f.id, ""),
              ),
            )}
          </div>
        </fieldset>
      );
    }
    if (f.kind === "town") {
      const typed = typeof v === "string" ? v : "";
      const other = otherTown || (typed !== "" && !towns.includes(typed));
      return (
        <fieldset className="eq-f" key={f.id}>
          <legend>{label}</legend>
          <div className="eq-opts">
            {towns.map((t) =>
              chip(t, id, t, !other && typed === t, false, () => {
                setOtherTown(false);
                set(f.id, t);
              }),
            )}
            {chip("other", id, copy.otherTown, other, false, () => {
              setOtherTown(true);
              set(f.id, "");
            })}
          </div>
          {other || towns.length === 0 ? (
            <input
              className="eq-in eq-other"
              type="text"
              autoComplete="address-level2"
              aria-label={copy.otherTownPlaceholder}
              placeholder={copy.otherTownPlaceholder}
              value={typed}
              onChange={(e) => set(f.id, e.target.value)}
            />
          ) : null}
        </fieldset>
      );
    }
    if (f.kind === "date") {
      return (
        <div className="eq-f" key={f.id}>
          <label htmlFor={id}>{label}</label>
          <input
            id={id}
            type="date"
            className="eq-in"
            min={today()}
            value={(v as string) ?? ""}
            onChange={(e) => set(f.id, e.target.value)}
          />
        </div>
      );
    }
    if (f.kind === "textarea") {
      return (
        <div className="eq-f" key={f.id}>
          <label htmlFor={id}>{label}</label>
          <textarea
            id={id}
            className="eq-in eq-ta"
            rows={3}
            placeholder={f.placeholder}
            value={(v as string) ?? ""}
            onChange={(e) => set(f.id, e.target.value)}
          />
        </div>
      );
    }
    return (
      <div className="eq-f" key={f.id}>
        <label htmlFor={id}>{label}</label>
        <div className={f.kind === "tel" ? "eq-tel" : undefined}>
          {f.kind === "tel" ? <span aria-hidden="true">+91</span> : null}
          <input
            id={id}
            className="eq-in"
            type={f.kind === "tel" ? "tel" : f.id === "email" ? "email" : "text"}
            inputMode={f.kind === "tel" ? "numeric" : undefined}
            autoComplete={
              f.id === "name"
                ? "name"
                : f.id === "mobile"
                  ? "tel-national"
                  : f.id === "email"
                    ? "email"
                    : "off"
            }
            placeholder={f.placeholder}
            value={(v as string) ?? ""}
            onChange={(e) => set(f.id, e.target.value)}
          />
        </div>
        {f.hint ? <p className="eq-hint">{f.hint}</p> : null}
      </div>
    );
  };

  const rows = steps.flatMap((s, si) => s.fields.map((f) => ({ f, si })));
  const progressText = step
    ? copy.stepOf.replace("{n}", String(screen + 1)).replace("{total}", String(steps.length))
    : screen === reviewAt
      ? copy.review
      : "";

  return (
    <div
      className="eq"
      ref={root}
      data-screen={screen === -1 ? "type" : screen === reviewAt ? "review" : "step"}
    >
      <header className="eq-head">
        <p className="type-eyebrow">{copy.eyebrow}</p>
        <p className="eq-note">{copy.note}</p>
        {flow ? (
          <div className="eq-prog-wrap">
            <div className="eq-prog" aria-hidden="true">
              {Array.from({ length: reviewAt + 1 }, (_, i) => (
                <i key={i} className={i <= screen ? "on" : ""} />
              ))}
            </div>
            <p className="eq-prog-t" role="status" aria-live="polite">
              {progressText}
            </p>
          </div>
        ) : null}
      </header>

      <div className="eq-grid">
        <div className="eq-main">
          <div className="eq-screen" key={`${flowId}-${screen}`} data-dir={dir}>
            {screen === -1 ? (
              <>
                <h3 className="eq-h" ref={heading} tabIndex={-1}>
                  {copy.title}
                </h3>
                <p className="eq-lead">{copy.lead}</p>
                <div className="eq-types" role="group" aria-label={copy.tabsLabel}>
                  {FLOWS.map((f) => {
                    const Icon = TYPE_ICON[f.id];
                    return (
                      <button key={f.id} type="button" className="eq-type" onClick={() => pick(f.id)}>
                        <span className="eq-ti" aria-hidden="true">
                          <Icon />
                        </span>
                        <span className="eq-tt">
                          <b>{copy.types[f.id]}</b>
                          <em>{f.tag}</em>
                        </span>
                        <ArrowRightIcon aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            {step ? (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (done) go(screen + 1);
                }}
              >
                <h3 className="eq-h" ref={heading} tabIndex={-1}>
                  {step.title}
                </h3>
                <p className="eq-lead">{step.lead}</p>
                <div className="eq-fields">{step.fields.map(renderField)}</div>
                {!done ? <p className="eq-need">{copy.needMore}</p> : null}
                <div className="eq-actions">
                  <button
                    type="button"
                    className="eq-back"
                    onClick={() => (screen === 0 ? reset() : go(screen - 1))}
                  >
                    {copy.back}
                  </button>
                  <button type="submit" className="eq-next" disabled={!done}>
                    {screen === steps.length - 1 ? copy.reviewBtn : copy.next}
                    <ArrowRightIcon aria-hidden="true" />
                  </button>
                </div>
              </form>
            ) : null}

            {screen === reviewAt && flow ? (
              <div>
                <h3 className="eq-h" ref={heading} tabIndex={-1}>
                  {copy.review}
                </h3>
                <p className="eq-lead">{copy.reviewLead}</p>
                <fieldset className="eq-f eq-pick">
                  <legend>{copy.chooseCreator}</legend>
                  {shortlist.length === 0 ? (
                    <p className="eq-hint">{copy.noCreator}</p>
                  ) : (
                    <div className="eq-opts">
                      {shortlist.map((c) => (
                        <label key={c.id} className="eq-chip eq-who">
                          <input
                            type="radio"
                            name={`${base}-creator`}
                            checked={chosen?.id === c.id}
                            onChange={() => setCreatorId(c.id)}
                          />
                          <span>
                            <i style={{ background: c.art }} aria-hidden="true" />
                            {c.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </fieldset>
                <label className="eq-consent">
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                  <span>{copy.consent}</span>
                </label>
                <button type="button" disabled aria-disabled="true" className="eq-send">
                  {copy.button}
                </button>
                <div className="eq-actions">
                  <button type="button" className="eq-back" onClick={() => go(reviewAt - 1)}>
                    {copy.back}
                  </button>
                  <button type="button" className="eq-back" onClick={reset}>
                    {copy.startOver}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <aside className="eq-ticket" data-show={screen === reviewAt} aria-label={copy.summary}>
          <div className="eq-ticket-top">
            <p className="eq-ticket-k">{copy.summary}</p>
            <p className="eq-ticket-t">{flow ? copy.types[flow.id] : copy.summaryEmpty}</p>
          </div>
          <ul className="eq-rows">
            {rows.map(({ f, si }) => {
              const text = show(f, answers[f.id]);
              return (
                <li key={f.id} className={text ? "eq-row filled" : "eq-row"}>
                  <span className="eq-rl">{f.label}</span>
                  <span className="eq-rv">{text || "—"}</span>
                  {screen === reviewAt ? (
                    <button type="button" className="eq-edit" onClick={() => go(si)}>
                      {copy.edit}
                      <span className="sr-only"> {f.label}</span>
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="eq-to">
            <p className="eq-ticket-k">{copy.recipients}</p>
            <div className={chosen ? "eq-by filled" : "eq-by"}>
              <span className="eq-av" style={chosen ? { background: chosen.art } : undefined}>
                {chosen ? <CheckCircleIcon aria-hidden="true" /> : null}
              </span>
              <span className="eq-sn">{chosen ? chosen.name : "—"}</span>
            </div>
            <p className="eq-hint">
              {chosen ? copy.creatorNote : shortlist.length ? copy.chooseCreator : copy.noCreator}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
