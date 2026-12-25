import { createTranslator, englishMessages, type MessageKey } from "@/i18n/translator";
import { istDate } from "@/lib/dates";

/**
 * The words and the destination of each notification. The database stores only a template name and a few facts;
 * everything a person reads is built here, on the server, so changing a sentence never touches the database.
 */
export const NOTICE_TEMPLATES = [
  "application_received",
  "application_new",
  "application_resubmitted",
  "application_changes",
  "application_approved",
  "application_declined",
  "page_submitted",
  "page_waiting",
  "page_approved",
  "page_reinstated",
  "page_sent_back",
  "page_suspended",
  "photo_approved",
  "photo_rejected",
  "logo_approved",
  "logo_rejected",
  "subscription_active",
  "subscription_expiring",
  "subscription_ended",
] as const;
export type NoticeTemplate = (typeof NOTICE_TEMPLATES)[number];

const known = (template: string): template is NoticeTemplate => (NOTICE_TEMPLATES as readonly string[]).includes(template);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idOf = (payload: Record<string, unknown>, key: string): string => {
  const v = payload[key];
  return typeof v === "string" && UUID.test(v) ? v : "";
};
const text = (payload: Record<string, unknown>, key: string): string => {
  const v = payload[key];
  return typeof v === "string" || typeof v === "number" ? String(v) : "";
};

/** Where the notification leads. Only ever a path on this site, built from checked ids. */
export function noticeHref(template: string, payload: Record<string, unknown>): string {
  switch (template) {
    case "application_new":
    case "application_resubmitted": {
      const id = idOf(payload, "applicationId");
      return id ? `/admin/applications/${id}` : "/admin/applications";
    }
    case "page_waiting": {
      const id = idOf(payload, "creatorId");
      return id ? `/admin/creators/${id}` : "/admin/pages";
    }
    case "application_received":
    case "application_changes":
    case "application_declined":
      return "/join";
    case "application_approved":
    case "page_submitted":
    case "page_approved":
    case "page_reinstated":
    case "page_sent_back":
    case "page_suspended":
      return "/creator";
    case "photo_approved":
    case "photo_rejected":
      return "/creator/photos";
    case "logo_approved":
    case "logo_rejected":
      return "/creator/profile";
    case "subscription_active":
    case "subscription_expiring":
    case "subscription_ended":
      return "/creator/subscription";
    default:
      return "/account";
  }
}

export function noticeText(template: string, payload: Record<string, unknown>): { title: string; body: string } {
  const t = createTranslator(englishMessages);
  const key = known(template) ? template : "generic";
  const vars = {
    business: text(payload, "businessName") || "Your page",
    revision: text(payload, "revision") || "2",
    count: text(payload, "count") || "1",
    note: text(payload, "note"),
    until: istDate(text(payload, "until"), ""),
  };
  return {
    title: t(`notices.items.${key}.title` as MessageKey),
    body: t(`notices.items.${key}.body` as MessageKey, vars).trim(),
  };
}
