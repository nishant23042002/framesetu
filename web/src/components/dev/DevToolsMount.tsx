import { isDevLike } from "@/config/env";
import type { DevAccount } from "./DevTools";

/** Test accounts that exist only in the local database's demo data. */
const ACCOUNTS: DevAccount[] = [
  { label: "Customer", number: "00000 00001" },
  { label: "Creator", number: "00000 00101" },
  { label: "Beauty creator", number: "00000 00107" },
  { label: "Team admin", number: "00000 00002", team: true },
];

/**
 * Puts the development helper on the page, in development and staging only. On the real site this renders nothing
 * and the helper's code is never loaded.
 */
export async function DevToolsMount() {
  if (!isDevLike) return null;
  const { DevTools } = await import("./DevTools");
  return <DevTools accounts={ACCOUNTS} />;
}
