import { formatMoney } from "@/lib/money/format";
import "@/styles/package-card.css";

export type PackageShown = {
  name: string;
  description: string | null;
  priceMinor: number | null;
  durationMinutes: number | null;
  travelFeeMinor: number | null;
  inclusions: string[];
};

/** One package as a customer reads it. The public page and the studio's preview draw the very same card. */
export function PackageView({ pack, children }: { pack: PackageShown; children?: React.ReactNode }) {
  const hours = pack.durationMinutes ? Math.round(pack.durationMinutes / 60) : null;
  return (
    <article className="pk">
      <h3>{pack.name}</h3>
      <p className="pk-price">{pack.priceMinor ? formatMoney(pack.priceMinor) : "Price on request"}</p>
      {hours || pack.travelFeeMinor ? (
        <p className="pk-meta">
          {hours ? <span>{hours === 1 ? "1 hour" : `${hours} hours`}</span> : null}
          {pack.travelFeeMinor ? <span>Travel {formatMoney(pack.travelFeeMinor)}</span> : null}
        </p>
      ) : null}
      {pack.description ? <p className="pk-about">{pack.description}</p> : null}
      {pack.inclusions.length ? (
        <ul>
          {pack.inclusions.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      ) : null}
      {children}
    </article>
  );
}
