// Runs after `next build`. In a production build it prints every placeholder still open, so nobody
// launches with "framesetu.example" or "+91 00000 00000" by accident. In local and staging builds it
// stays quiet. Source of truth: src/config/placeholders.ts (mirrored in PLACEHOLDERS.md).
import { PLACEHOLDERS } from "../src/config/placeholders";

const appEnv = process.env.APP_ENV || (process.env.NODE_ENV === "production" ? "production" : "local");

if (appEnv === "production") {
  const open = PLACEHOLDERS.filter((p) => p.placeholder);
  if (open.length === 0) {
    console.log("\nPlaceholders: none open.");
  } else {
    console.log(`\nPlaceholders still open in this PRODUCTION build (${open.length}):`);
    for (const p of open) console.log(`  - ${p.id}: ${p.what} [supplied by: ${p.supplier}]`);
    console.log("Clear them in src/config and PLACEHOLDERS.md before launch.\n");
  }
}
