// Copies the finished logo kit (assets/brand/logo, never redrawn) into the app.
// Run from web/: pnpm brand:sync. The copies are committed, so a deploy with web/ as the root works.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..");
const kit = join(web, "..", "assets", "brand", "logo");

/** [file in the kit, destination under web/] */
const copies = [
  // Used in pages and emails
  ["framesetu-wordmark.svg", "public/brand/framesetu-wordmark.svg"],
  ["framesetu-wordmark-dark.svg", "public/brand/framesetu-wordmark-dark.svg"],
  ["framesetu-logo-primary.svg", "public/brand/framesetu-logo-primary.svg"],
  ["framesetu-logo-primary-dark.svg", "public/brand/framesetu-logo-primary-dark.svg"],
  ["framesetu-logo-full.svg", "public/brand/framesetu-logo-full.svg"],
  ["framesetu-logo-full-dark.svg", "public/brand/framesetu-logo-full-dark.svg"],
  ["framesetu-mark.svg", "public/brand/framesetu-mark.svg"],
  ["framesetu-mark-dark.svg", "public/brand/framesetu-mark-dark.svg"],
  ["framesetu-brackets.svg", "public/brand/framesetu-brackets.svg"],
  ["framesetu-brackets-animated.svg", "public/brand/framesetu-brackets-animated.svg"],
  // Web manifest icons
  ["icons/icon-192.png", "public/brand/icons/icon-192.png"],
  ["icons/icon-512.png", "public/brand/icons/icon-512.png"],
  ["icons/icon-maskable-512.png", "public/brand/icons/icon-maskable-512.png"],
  // Next.js file conventions for tab icons (src/app/icon.svg, favicon.ico, apple-icon.png)
  ["favicon.svg", "src/app/icon.svg"],
  ["icons/favicon.ico", "src/app/favicon.ico"],
  ["icons/apple-touch-icon.png", "src/app/apple-icon.png"],
];

for (const [from, to] of copies) {
  const dest = join(web, to);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(kit, from), dest);
  console.log(`copied ${from} -> ${to}`);
}
