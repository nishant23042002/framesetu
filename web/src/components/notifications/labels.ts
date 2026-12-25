import type { Translate } from "@/i18n/translator";
import type { NoticeLabels } from "./NoticeCenter";

export function buildNoticeLabels(t: Translate): NoticeLabels {
  return {
    title: t("notices.title"),
    empty: t("notices.empty"),
    markAll: t("notices.markAll"),
    close: t("notices.close"),
    loading: t("notices.loading"),
    new: t("notices.new"),
  };
}
