import type { CreatorFacts } from "@/lib/admin/creator-facts";
import { istDate } from "@/lib/dates";
import { Chip } from "./ui";

/** What is in place and what is missing for this creator's page. */
export function Readiness({
  facts,
  minPhotos,
  rightsDeclared,
  phoneConfirmed,
  isDemo,
}: {
  facts: CreatorFacts | undefined;
  minPhotos: number;
  rightsDeclared: boolean;
  phoneConfirmed: boolean;
  isDemo: boolean;
}) {
  if (!facts) return null;
  const phone = facts.phoneByCode || phoneConfirmed;
  return (
    <ul className="pt-row" aria-label="Readiness">
      <li>
        <Chip tone={facts.approved >= minPhotos ? "ok" : "warn"}>
          {facts.approved} of {minPhotos} photos approved
        </Chip>
      </li>
      {facts.waiting ? (
        <li>
          <Chip tone="warn">{facts.waiting} photos waiting</Chip>
        </li>
      ) : null}
      <li>
        <Chip>{facts.packages} packages</Chip>
      </li>
      <li>
        <Chip tone={facts.emailVerified ? "ok" : "warn"}>{facts.emailVerified ? "Email verified" : "Email not verified"}</Chip>
      </li>
      <li>
        <Chip tone={phone ? "ok" : "warn"}>{facts.phoneByCode ? "Mobile verified" : phoneConfirmed ? "Mobile confirmed by the team" : "Mobile not confirmed"}</Chip>
      </li>
      <li>
        <Chip tone={rightsDeclared ? "ok" : "warn"}>{rightsDeclared ? "Rights declared" : "Rights not declared"}</Chip>
      </li>
      <li>
        <Chip tone={facts.paidUntil || isDemo ? "ok" : "warn"}>
          {isDemo ? "Placeholder" : facts.paidUntil ? `Paid until ${istDate(facts.paidUntil)}` : "No active plan: not shown"}
        </Chip>
      </li>
    </ul>
  );
}
