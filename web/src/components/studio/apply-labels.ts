import type { Translate } from "@/i18n/translator";

/** The words of the newer parts of the application form (messages "apply.*"). */
const KEYS = [
  "typeTitle",
  "deliveryTitle",
  "deliveryHint",
  "addressLabel",
  "addressHint",
  "workTitle",
  "workLead",
  "workRequired",
  "workFound",
  "linkLabel",
  "linkBad",
  "addLink",
  "noteLabel",
  "proofTitle",
  "proofLead",
  "idLabel",
  "idNone",
  "last4Label",
  "refLabel",
  "proofNever",
  "declare",
  "display",
  "terms",
  "sendNote",
  "actionEyebrow",
  "actionTitle",
  "actionLead",
  "againTitle",
  "againLead",
  "teamAsked",
  "openStep",
  "restored",
  "startOver",
  "send",
  "resubmit",
  "sending",
] as const;
export type ApplyLabels = Record<(typeof KEYS)[number], string>;

export function buildApplyLabels(t: Translate): ApplyLabels {
  // "{n}" stays in linkLabel: the form numbers the links itself.
  return Object.fromEntries(KEYS.map((k) => [k, t(`apply.${k}`, { n: "{n}" })])) as ApplyLabels;
}
