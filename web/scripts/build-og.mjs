// Builds the Open Graph / Twitter share image (1200 x 630) from the finished dark primary logo
// on midnight. The image is the logo card, not a photograph (prompt 6A.7).
// Run from web/: pnpm brand:og
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..");
const svg = readFileSync(
  join(web, "..", "assets", "brand", process.env.BRAND_KIT || "logo-v1", "framesetu-logo-primary-dark.svg"),
);

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_WIDTH = 940;

const logo = await sharp(svg, { density: 300 }).resize({ width: LOGO_WIDTH }).png().toBuffer();
const meta = await sharp(logo).metadata();
const left = Math.round((WIDTH - (meta.width ?? LOGO_WIDTH)) / 2);
const top = Math.round((HEIGHT - (meta.height ?? 288)) / 2);

const card = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#0A1226" } })
  .composite([{ input: logo, left, top }])
  .png({ compressionLevel: 9 })
  .toBuffer();

for (const name of ["opengraph-image.png", "twitter-image.png"]) {
  writeFileSync(join(web, "src", "app", name), card);
  console.log(`wrote src/app/${name} (${card.length} bytes)`);
}
const alt = "FRAMESETU: Every Moment Deserves Its Frame.";
writeFileSync(join(web, "src", "app", "opengraph-image.alt.txt"), alt);
writeFileSync(join(web, "src", "app", "twitter-image.alt.txt"), alt);
