import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Records what the screen really shows during a transition (the browser's own screencast, one frame per
 * paint), so flashes and jumps can be seen frame by frame. Run with the production server on port 3100
 * (APP_ENV=local pnpm exec next start --port 3100):
 *   node scripts/record-frames.mjs <scenario> [baseUrl]
 * Scenarios: menu-phone, menu-close-phone, discover-desktop, theme-desktop, theme-phone, load-desktop,
 * logo-hover-desktop, logo-long. Frames are written to $FRAMES_OUT/frames/<scenario>/ (default: the system temp folder) as
 * NNN_<ms>.jpg, ready to be tiled into a contact sheet and looked at.
 */
const scenario = process.argv[2];
const base = process.argv[3] || "http://localhost:3100";
const out = join(process.env.FRAMES_OUT || tmpdir(), "frames", scenario);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const scenarios = {
  "menu-phone": {
    w: 390,
    h: 844,
    theme: "light",
    mobile: true,
    run: async (p) => p.getByRole("button", { name: "Menu" }).click(),
  },
  "menu-phone-dark": {
    w: 390,
    h: 844,
    theme: "dark",
    mobile: true,
    run: async (p) => p.getByRole("button", { name: "Menu" }).click(),
  },
  "menu-close-phone": {
    w: 390,
    h: 844,
    theme: "light",
    mobile: true,
    pre: async (p) => {
      await p.getByRole("button", { name: "Menu" }).click();
      await p.waitForTimeout(1600);
    },
    run: async (p) => p.getByRole("button", { name: "Close menu" }).click(),
  },
  "discover-desktop": {
    w: 1440,
    h: 900,
    theme: "light",
    run: async (p) => p.getByRole("button", { name: "Discover" }).hover(),
  },
  "theme-desktop": {
    w: 1440,
    h: 900,
    theme: "light",
    run: async (p) => p.getByRole("button", { name: "Switch to dark theme" }).first().click(),
  },
  "theme-phone": {
    w: 390,
    h: 844,
    theme: "light",
    mobile: true,
    run: async (p) => p.getByRole("button", { name: "Switch to dark theme" }).first().click(),
  },
  "load-desktop": { w: 1440, h: 900, theme: "light", load: true },
  "logo-hover-desktop": { w: 1440, h: 900, theme: "light", run: async (p) => p.locator("body > header .hdr-logo").hover() },
  "logo-long": { w: 1440, h: 900, theme: "light", load: true, hold: 21000 },
  "logo-long-dark": { w: 1440, h: 900, theme: "dark", load: true, hold: 21000 },
};
const s = scenarios[scenario];
if (!s) throw new Error("unknown scenario");

const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({
  viewport: { width: s.w, height: s.h },
  deviceScaleFactor: 1,
  ...(s.mobile ? { hasTouch: true, isMobile: true } : {}),
});
const page = await ctx.newPage();
await page.addInitScript((t) => localStorage.setItem("fs-theme", t), s.theme);
const cdp = await ctx.newCDPSession(page);
const frames = [];
cdp.on("Page.screencastFrame", async (f) => {
  frames.push({ t: f.metadata.timestamp, data: f.data });
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});

if (s.load) {
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 70, everyNthFrame: 1 });
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.waitForTimeout(s.hold ?? 3500);
} else {
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2800);
  if (s.pre) await s.pre(page);
  await page.waitForTimeout(400);
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 70, everyNthFrame: 1 });
  await page.waitForTimeout(250);
  await s.run(page);
  await page.waitForTimeout(1800);
}
await cdp.send("Page.stopScreencast");
const t0 = frames[0]?.t ?? 0;
frames.forEach((f, i) =>
  writeFileSync(
    join(out, `${String(i).padStart(3, "0")}_${Math.round((f.t - t0) * 1000)}ms.jpg`),
    Buffer.from(f.data, "base64"),
  ),
);
console.log(scenario, frames.length, "frames");
await browser.close();
