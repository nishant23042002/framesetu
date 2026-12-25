/** The words and colour of every status shown in the console. */
export type Tone = "ok" | "warn" | "bad" | "info" | "off";

export const APPLICATION_STATUS: Record<string, { label: string; tone: Tone }> = {
  submitted: { label: "Pending verification", tone: "warn" },
  changes_requested: { label: "Changes requested", tone: "info" },
  approved: { label: "Approved", tone: "ok" },
  declined: { label: "Declined", tone: "bad" },
  withdrawn: { label: "Withdrawn", tone: "off" },
};

export const CREATOR_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "off" },
  pending: { label: "Waiting for approval", tone: "warn" },
  approved: { label: "Approved", tone: "ok" },
  rejected: { label: "Sent back", tone: "info" },
  suspended: { label: "Suspended", tone: "bad" },
};

export const PHOTO_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Waiting", tone: "warn" },
  approved: { label: "Approved", tone: "ok" },
  rejected: { label: "Rejected", tone: "bad" },
};

export const REPORT_STATUS: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "warn" },
  reviewing: { label: "Being looked at", tone: "info" },
  actioned: { label: "Action taken", tone: "ok" },
  dismissed: { label: "Dismissed", tone: "off" },
};

export const ROLE_LABEL: Record<string, string> = {
  customer: "Customer",
  creator: "Creator",
  moderator: "Moderator",
  verifier: "Verifier",
  admin: "Admin",
};

export const TYPE_LABEL: Record<string, string> = { individual: "Individual", studio: "Studio", salon_parlour: "Salon or parlour" };

/** Text typed into a search box, made safe to put inside a PostgREST "or" filter. */
export const searchTerm = (value: string | string[] | undefined): string =>
  String(Array.isArray(value) ? (value[0] ?? "") : (value ?? ""))
    .replace(/[,()%*\\"']/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

export const one = (value: string | string[] | undefined): string => (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""));
