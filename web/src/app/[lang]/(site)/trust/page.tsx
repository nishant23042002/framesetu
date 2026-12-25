import Link from "next/link";
import { DocPage, docMetadata } from "@/components/docs/DocPage";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import type { MessageKey } from "@/i18n/translator";

export const generateMetadata = () => docMetadata("trust");

export default async function TrustPage() {
  const { t, locale } = await getTranslator();
  return (
    <DocPage slug="trust">
      <div className="dc-cards">
        {([1, 2, 3] as const).map((level) => (
          <div className="dc-card" key={level}>
            <small>{t(`home.trust.l${level}` as MessageKey)}</small>
            <h2>{t(`home.trust.t${level}` as MessageKey)}</h2>
            {/* Each level also has every check of the levels before it. */}
            {level === 2 ? <p>{t("home.trust.plus")}</p> : null}
            <ul>
              {(level === 1 ? ["a", "b", "c", "d", "e"] : level === 2 ? ["a", "b", "c", "d", "e"] : ["a", "b", "c"]).map((x) => (
                <li key={x}>{t(`home.trust.i${level}${x}` as MessageKey)}</li>
              ))}
            </ul>
          </div>
        ))}
        <div className="dc-card">
          <h2>{t("footer.report")}</h2>
          <p>{t("home.trust.p3")}</p>
          <Link className="dc-action" href={localizedPath(locale, "/report")}>
            {t("report.page")}
          </Link>
        </div>
      </div>
      <ul className="dc-pledges">
        <li>{t("home.trust.p1")}</li>
        <li>{t("home.trust.p2")}</li>
      </ul>
    </DocPage>
  );
}
