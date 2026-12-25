import type { Translate } from "@/i18n/translator";
import type { ReportLabels } from "./ReportButton";

/** The words of the report form, built on the server so no translation code reaches the browser. */
export function reportLabels(t: Translate): ReportLabels {
  return {
    page: t("report.page"),
    photo: t("report.photo"),
    pageTitle: t("report.pageTitle"),
    photoTitle: t("report.photoTitle"),
    intro: t("report.intro"),
    reason: t("report.reason"),
    reasonPick: t("report.reasonPick"),
    reasons: {
      not_theirs: t("report.reasons.not_theirs"),
      no_consent: t("report.reasons.no_consent"),
      unsuitable: t("report.reasons.unsuitable"),
      wrong: t("report.reasons.wrong"),
      fake: t("report.reasons.fake"),
      other: t("report.reasons.other"),
    },
    details: t("report.details"),
    contact: t("report.contact"),
    contactHint: t("report.contactHint"),
    send: t("report.send"),
    sending: t("report.sending"),
    cancel: t("report.cancel"),
    close: t("report.close"),
    doneTitle: t("report.doneTitle"),
    doneBody: t("report.doneBody"),
    errors: {
      pickReason: t("report.errors.pickReason"),
      needDetails: t("report.errors.needDetails"),
      invalid: t("report.errors.invalid"),
      tooMany: t("report.errors.tooMany"),
      gone: t("report.errors.gone"),
      failed: t("report.errors.failed"),
    },
  };
}
