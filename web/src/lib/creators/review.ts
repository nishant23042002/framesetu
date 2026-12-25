/**
 * The steps of the application form and the team's review of them. Shared by the form (which shows the team's
 * note on the step it is about), the applicant's status page and the team console. Pure and tested.
 */
export const APPLICATION_STEPS = [
  { id: "you", label: "Who you are" },
  { id: "reach", label: "How to reach you" },
  { id: "where", label: "Where you work" },
  { id: "what", label: "What you do" },
  { id: "price", label: "Price and experience" },
  { id: "gear", label: "Gear and teaching" },
  { id: "about", label: "About you" },
  { id: "work", label: "Your work" },
  { id: "proof", label: "Proof it is you" },
] as const;
export type StepId = (typeof APPLICATION_STEPS)[number]["id"];
export type SectionFeedback = Partial<Record<StepId, string>>;

const isStepId = (id: string): id is StepId => APPLICATION_STEPS.some((s) => s.id === id);
export const stepLabel = (id: string) => APPLICATION_STEPS.find((s) => s.id === id)?.label ?? id;

/** The stored notes, keeping only known steps with something written. In the order of the form. */
export function readFeedback(json: unknown): SectionFeedback {
  if (!json || typeof json !== "object" || Array.isArray(json)) return {};
  const source = json as Record<string, unknown>;
  const out: SectionFeedback = {};
  for (const { id } of APPLICATION_STEPS) {
    const v = source[id];
    if (isStepId(id) && typeof v === "string" && v.trim()) out[id] = v.trim().slice(0, 500);
  }
  return out;
}

/** What a person in the team ticks after checking. The applicant can read these, so there are no free notes. */
export const VERIFICATION_CHECKS = [
  { id: "contact", label: "Genuine contact and phone", hint: "You called or messaged the number and the person answers for this business." },
  { id: "identity", label: "Business and identity consistent", hint: "Name, business, type and any reference agree with each other." },
  { id: "work", label: "Portfolio and work links verified", hint: "The links open and show their own work." },
  { id: "area", label: "Services and area accurate", hint: "What they offer and where they work is believable." },
  { id: "price", label: "Pricing reasonable", hint: "The starting price makes sense for the work and place." },
] as const;
export type CheckId = (typeof VERIFICATION_CHECKS)[number]["id"];
export type CheckResult = { ok: boolean; by: string; at: string };
export type Checks = Partial<Record<CheckId, CheckResult>>;

export function readChecks(json: unknown): Checks {
  if (!json || typeof json !== "object" || Array.isArray(json)) return {};
  const source = json as Record<string, unknown>;
  const out: Checks = {};
  for (const { id } of VERIFICATION_CHECKS) {
    const v = source[id] as Partial<CheckResult> | undefined;
    if (v && typeof v === "object" && typeof v.ok === "boolean") out[id] = { ok: v.ok, by: String(v.by ?? ""), at: String(v.at ?? "") };
  }
  return out;
}

/** The checklist after the team changes what is ticked: only what changed gets a new name and time. */
export function mergeChecks(before: Checks, ticked: readonly string[], by: string, at: string): Checks {
  const out: Checks = {};
  for (const { id } of VERIFICATION_CHECKS) {
    const ok = ticked.includes(id);
    const old = before[id];
    out[id] = old && old.ok === ok ? old : { ok, by, at };
  }
  return out;
}
