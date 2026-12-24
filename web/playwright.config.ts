import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against a production build (`pnpm build`, then `pnpm test:e2e`), in Microsoft
 * Edge, which is already installed on the development machine, so no browser download is needed.
 * The build must be made with APP_ENV=local (set in web/.env.local) so the developer-only style
 * guide page exists. Phone tests use a Pixel 7 profile; desktop tests use a 1440 x 900 window.
 */
// Port 3000, the same as pnpm dev: the local Supabase sign-in hook calls http://host.docker.internal:3000
// (supabase/config.jsonc). Close pnpm dev before running the tests.
const PORT = Number(process.env.PLAYWRIGHT_PORT || 3000);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "msedge",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel: "msedge" } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `pnpm exec next start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Never reuse a running dev server: the tests need the production build.
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE === "1",
    env: { APP_ENV: "local", OTP_LIMITS: "on" },
    timeout: 120_000,
  },
});
