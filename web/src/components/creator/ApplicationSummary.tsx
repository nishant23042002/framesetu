import { groupAreas, headline } from "@/config/creator-studio";
import {
  BUSINESS_TYPE_LABEL,
  DELIVERY_LABEL,
  ID_TYPE_LABEL,
  isPublicLink,
  type ApplicationInput,
} from "@/lib/creators/application";
import { parseAmount, rupees } from "@/lib/studio-parse";

const href = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

/**
 * A submitted application, read only. Used by the applicant ("what did I send?") and by the team's review, so
 * both look at exactly the same thing. Server component.
 */
export function ApplicationSummary({ input, title, open }: { input: ApplicationInput; title: string; open?: boolean }) {
  const p = input.profile;
  const rows: [string, React.ReactNode][] = [
    ["Business", p.business],
    ["Kind", input.type ? BUSINESS_TYPE_LABEL[input.type] : "Not said"],
    ["Contact person", p.owner],
    ["Does", headline(p.crafts)],
    ["Mobile", p.phones.filter((x) => x.number).map((x) => `+91 ${x.number}${x.whatsapp ? " (WhatsApp)" : ""}`).join(", ")],
    ["Email", p.email || "Not given"],
    ["Based in", p.bases.join(" and ")],
    ["Works in", groupAreas(p.areas).join("; ")],
    ["Where the work is done", input.deliveryModes.map((m) => DELIVERY_LABEL[m]).join(", ") || "Not said"],
    ["Studio or salon address", input.studioAddress || "Not given"],
    ["Services", input.services.join(", ")],
    ["Style", input.styles.join(", ") || "Not said"],
    ["Starting price", p.quoteOnly ? "A quote for each job" : `${rupees(parseAmount(p.price))} ${p.unit} (typed: ${p.price})`],
    ["Working since", p.since || "Not said"],
    ["Team size", p.team || "Not said"],
    ["Speciality", p.speciality || "Not said"],
    ["Languages", p.languages.join(", ") || "Not said"],
    ["About", [p.about.en, p.about.mr].filter(Boolean).join("\n") || "Not written"],
    ["Instagram", p.instagram || "Not given"],
    ["YouTube", p.youtube || "Not given"],
    ["Facebook", p.facebook || "Not given"],
    [
      "Links to work",
      input.workLinks.length === 0 ? (
        "None"
      ) : (
        <ul>
          {input.workLinks.map((l) => (
            <li key={l}>
              {isPublicLink(l) ? (
                <a href={href(l)} target="_blank" rel="noopener noreferrer nofollow">
                  {l}
                </a>
              ) : (
                l
              )}
            </li>
          ))}
        </ul>
      ),
    ],
    ["Government ID", input.proof.idType ? `${ID_TYPE_LABEL[input.proof.idType]}, ends ${input.proof.idLast4}` : "Not given"],
    ["Business registration", input.proof.businessRef || "Not given"],
    ["Note to the team", input.note || "None"],
  ];
  return (
    <details className="cs-summary" open={open}>
      <summary>{title}</summary>
      <dl>
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
