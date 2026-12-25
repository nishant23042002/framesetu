import Link from "next/link";
import { DocPage, docMetadata } from "@/components/docs/DocPage";
import { site } from "@/config/site";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";

export const generateMetadata = () => docMetadata("contact");

export default async function ContactPage() {
  const { t, locale } = await getTranslator();
  const path = (p: string) => localizedPath(locale, p);
  return (
    <DocPage slug="contact">
      <div className="dc-cards">
        <div className="dc-card">
          <h2>Call us</h2>
          <p>{site.phone}</p>
          <a className="dc-action" href={site.phoneHref}>
            Call
          </a>
        </div>
        <div className="dc-card">
          <h2>Write to us</h2>
          <p>{site.email}</p>
          <a className="dc-action" href={`mailto:${site.email}`}>
            Send an email
          </a>
        </div>
        <div className="dc-card">
          <h2>{t("footer.join")}</h2>
          <p>Apply to have your own page. The team reads every application.</p>
          <Link className="dc-action" href={path("/join")}>
            Apply
          </Link>
        </div>
        <div className="dc-card">
          <h2>{t("footer.report")}</h2>
          <p>A page or photo that should not be here. No account needed.</p>
          <Link className="dc-action" href={path("/report")}>
            {t("report.page")}
          </Link>
        </div>
      </div>
    </DocPage>
  );
}
