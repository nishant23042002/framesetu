import { chromium } from "@playwright/test";
import { gzipSync } from "node:zlib";

/** Local lab measurement, not a real-phone field result. Run with next start on port 3100. */
const url = process.env.M2A_BASE_URL || "http://localhost:3100";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const results = [];
try {
  for (let run = 1; run <= 3; run++) {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.__m2a = { lcp: 0, cls: 0, shifts: [] };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__m2a.lcp = Math.max(window.__m2a.lcp, e.startTime);
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) {
            window.__m2a.cls += e.value;
            if (e.value > 0.01)
              window.__m2a.shifts.push({
                score: Number(e.value.toFixed(4)),
                time: Math.round(e.startTime),
                fonts: document.fonts.status,
                sources: e.sources?.map((s) => ({
                  node: `${s.node?.tagName || "?"}.${s.node?.className || ""}`.slice(0, 75),
                  before:
                    s.previousRect &&
                    [s.previousRect.x, s.previousRect.y, s.previousRect.width, s.previousRect.height].map(
                      Math.round,
                    ),
                  after:
                    s.currentRect &&
                    [s.currentRect.x, s.currentRect.y, s.currentRect.width, s.currentRect.height].map(
                      Math.round,
                    ),
                })),
              });
          }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const assets = new Map();
    page.on("response", async (r) => {
      const pathname = new URL(r.url()).pathname;
      if (!pathname.endsWith(".js") && !pathname.endsWith(".css")) return;
      try {
        assets.set(r.url(), {
          kind: pathname.endsWith(".js") ? "js" : "css",
          bytes: gzipSync(await r.body()).length,
        });
      } catch {
        /* a cancelled asset */
      }
    });
    const response = await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    const timing = await page.evaluate(() => ({
      lcp: window.__m2a.lcp,
      cls: window.__m2a.cls,
      shifts: window.__m2a.shifts,
      ttfb: performance.getEntriesByType("navigation")[0]?.responseStart,
      images: [...document.images]
        .filter((img) => img.getBoundingClientRect().top < innerHeight)
        .map((img) => img.currentSrc),
    }));
    const js = [...assets.values()].filter((a) => a.kind === "js").reduce((n, a) => n + a.bytes, 0);
    const css = [...assets.values()].filter((a) => a.kind === "css").reduce((n, a) => n + a.bytes, 0);
    const entry = {
      run,
      status: response?.status(),
      lcpMs: Math.round(timing.lcp),
      cls: Number(timing.cls.toFixed(4)),
      ttfbMs: Math.round(timing.ttfb),
      jsGzipKB: Number((js / 1024).toFixed(1)),
      cssGzipKB: Number((css / 1024).toFixed(1)),
      firstScreenImages: timing.images.length,
      largeShifts: timing.shifts,
    };
    results.push(entry);
    console.log(JSON.stringify(entry));
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(
  "median",
  JSON.stringify(
    Object.fromEntries(
      ["lcpMs", "cls", "ttfbMs", "jsGzipKB", "cssGzipKB"].map((k) => [
        k,
        [...results].map((r) => r[k]).sort((a, b) => a - b)[1],
      ]),
    ),
  ),
);
