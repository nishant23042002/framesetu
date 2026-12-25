import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Crumbs } from "@/components/layout/Crumbs";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import type { MessageKey } from "@/i18n/translator";
import { LEGAL_UPDATED, infoPages, type InfoSlug } from "@content/pages";
import "@/styles/doc.css";

/** The help and legal pages, in the order of the side list. Names are the footer's, so they match. */
const LIST: { slug: InfoSlug; key: MessageKey }[] = [
  { slug: "trust", key: "footer.trust" },
  { slug: "faq", key: "footer.faq" },
  { slug: "contact", key: "footer.contact" },
  { slug: "report", key: "footer.report" },
  { slug: "terms", key: "footer.terms" },
  { slug: "privacy", key: "footer.privacy" },
  { slug: "cookies", key: "footer.cookies" },
];

export async function docMetadata(slug: InfoSlug): Promise<Metadata> {
  const { locale } = await getTranslator();
  const page = infoPages[slug];
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: localizedPath(locale, `/${slug}`) },
    // Drafts are not for search results, and neither is the report form.
    robots: page.draft || slug === "report" ? { index: false } : undefined,
  };
}

/** `children` sit between the introduction and the written sections. */
export async function DocPage({ slug, children }: { slug: InfoSlug; children?: ReactNode }) {
  if (!features.legalPages) notFound();
  const { t, locale } = await getTranslator();
  const page = infoPages[slug];
  return (
    <div className="wrap dc">
      <Crumbs items={[{ label: t("discover.home"), href: localizedPath(locale, "/") }, { label: page.title }]} />
      <div className="dc-grid">
        <nav className="dc-nav" aria-label="Help and legal">
          <ul>
            {LIST.map((item) => (
              <li key={item.slug}>
                <Link href={localizedPath(locale, `/${item.slug}`)} aria-current={item.slug === slug ? "page" : undefined}>
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="dc-body">
          <h1>{page.title}</h1>
          <p className="dc-intro">{page.intro}</p>
          {page.draft ? (
            <p className="dc-draft">
              <b>Draft, last changed {LEGAL_UPDATED}.</b>
              This page has not yet been checked by a lawyer and is not final.
            </p>
          ) : null}
          {children}
          {page.blocks.map((block) => (
            <section key={block.heading}>
              <h2>{block.heading}</h2>
              {block.text?.map((p) => <p key={p}>{p}</p>)}
              {block.list ? (
                <ul>
                  {block.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
