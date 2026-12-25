import { devToolsOn } from "@/config/env";
import { DevTools, type DevAccount } from "./DevTools";

/** Test accounts that exist only in the local database's demo data. */
const ACCOUNTS: DevAccount[] = [
  { label: "Customer", number: "00000 00001" },
  { label: "Applicant (Pending)", number: "00000 00201", applicant: "pending" },
  { label: "Applicant (Changes Requested)", number: "00000 00202", applicant: "changes" },
  { label: "Creator (Approved)", number: "00000 00101" },
  { label: "Beauty creator", number: "00000 00107" },
  { label: "Team admin", number: "00000 00002", team: true },
];

/**
 * Puts the development helper on the page, on a developer's computer only. On any public address this renders nothing
 * and the helper never appears (its small client reference is all the build keeps).
 */
export function DevToolsMount() {
  if (!devToolsOn) return null;
  return <DevTools accounts={ACCOUNTS} />;
}
