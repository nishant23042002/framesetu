import { getTranslator } from "@/i18n/messages";
import { localizedPath } from "@/i18n/config";
import { ButtonLink } from "@/components/ui/Button";

/** Shown when a page calls notFound(). Unmatched addresses use app/global-not-found.tsx. */
export default async function NotFound() {
  const { t, locale } = await getTranslator();
  return (
    <div className="wrap py-20 sm:py-28">
      <p className="type-eyebrow">404</p>
      <h1 className="mt-3 max-w-[14em] type-h2">{t("notFound.title")}</h1>
      <p className="mt-4 max-w-md text-muted">{t("notFound.text")}</p>
      <div className="mt-8">
        <ButtonLink href={localizedPath(locale, "/")}>{t("notFound.backHome")}</ButtonLink>
      </div>
    </div>
  );
}
