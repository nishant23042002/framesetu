import { z } from "zod";

/**
 * What a visitor can report, shared by the form and the server so they cannot drift apart. The label is what is
 * stored in reports.reason and what the team reads.
 */
export const REPORT_REASONS = {
  not_theirs: "The photos are not their work",
  no_consent: "I am in a photo and did not agree",
  unsuitable: "Offensive or unsuitable",
  wrong: "Wrong or misleading information",
  fake: "Fake profile or pretending to be someone",
  other: "Something else",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export const reportSchema = z
  .object({
    targetType: z.enum(["creator", "item"]),
    targetId: z.guid(),
    reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]]),
    details: z.string().trim().max(2000),
    contact: z.string().trim().max(200),
    /** A field people never see. Only a bot fills it. */
    trap: z.string().max(200),
  })
  // "Something else" says nothing on its own, so the team needs a few words.
  .refine((r) => r.reason !== "other" || r.details.length > 0, { path: ["details"] });
