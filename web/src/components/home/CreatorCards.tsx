import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon, PinIcon, VerifiedIcon } from "@/components/ui/icons";
import { getTranslator } from "@/i18n/messages";
import { formatMoney } from "@/lib/money/format";
import type { CreatorCard } from "@/lib/catalog/types";
import { SaveButton } from "./SaveButton";

/**
 * Featured creators: one portrait card per category. The big picture is the creator's lead work; two more
 * pieces of their work are stacked half over its lower edge, and a gold seal sits across the other corner when
 * the creator is verified. On a phone the cards are a swipe rail; from 561px a grid. When the creator page
 * exists (`hrefFor` given) the whole card is its link.
 */
export async function CreatorCards({
  creators,
  hrefFor,
  layout = "rail",
  labelledBy = "creators-h",
}: {
  creators: CreatorCard[];
  hrefFor?: (creator: CreatorCard) => string;
  /** "rail": a swipe row on a phone (the home page). "list": one under another, for pages that list many. */
  layout?: "rail" | "list";
  /** The heading that names this list. */
  labelledBy?: string;
}) {
  const { t } = await getTranslator();
  return (
    <ul
      className="cr-grid"
      data-count={Math.min(creators.length, 4)}
      data-layout={layout}
      data-reveal="stagger"
      // A row that scrolls sideways must be reachable from the keyboard.
      tabIndex={layout === "rail" ? 0 : undefined}
      aria-labelledby={labelledBy}
    >
      {creators.map((c, i) => (
        <li key={c.id} className="cr-card" style={{ "--i": i } as React.CSSProperties}>
          <div className="cr-pic">
            <div className="cr-main">
              <span className="cr-art" style={{ background: c.art[0] }} />
            </div>
            {hrefFor ? <Link className="cr-picgo" href={hrefFor(c)} prefetch={false} tabIndex={-1} aria-hidden="true" /> : null}
            <span className="cr-role">{c.role}</span>
            {c.isDemo ? <span className="demo-tag cr-demo">{t("home.demoLabel")}</span> : null}
            <SaveButton
              creator={{ id: c.id, name: c.name, art: c.art[0] }}
              saveLabel={t("home.creators.save", { name: c.name })}
              removeLabel={t("home.creators.remove", { name: c.name })}
            />
            <span className="cr-work" aria-hidden="true">
              <span className="cr-th cr-th-a" style={{ background: c.art[1] }} />
              <span className="cr-th cr-th-b" style={{ background: c.art[2] }} />
            </span>
            <span className={c.verified ? "cr-seal" : "cr-seal cr-seal-plain"} aria-hidden="true">
              {c.verified ? <VerifiedIcon aria-hidden="true" /> : <CheckCircleIcon aria-hidden="true" />}
            </span>
          </div>
          <div className="cr-body">
            <p className="cr-num">{t("home.creators.number", { n: String(c.number).padStart(2, "0") })}</p>
            <h3 className="cr-name">{c.name}</h3>
            {c.town ? (
              <p className="cr-town">
                <PinIcon aria-hidden="true" />
                {c.town}
              </p>
            ) : null}
            {c.services.length > 0 ? (
              <ul className="cr-tags">
                {c.services.slice(0, 2).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            ) : null}
            <p className={c.verified ? "cr-ver cr-ver-ok" : "cr-ver"}>{c.badge}</p>
            <div className="cr-foot">
              {c.fromPriceMinor !== null ? (
                <span className="cr-price">
                  {t("home.creators.from")} <b>{formatMoney(c.fromPriceMinor)}</b>
                </span>
              ) : (
                <span className="cr-new">{t("home.creators.new")}</span>
              )}
              {hrefFor ? (
                <Link className="cr-go" href={hrefFor(c)} prefetch={false}>
                  {t("home.creators.view")}
                  <ArrowRightIcon aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
