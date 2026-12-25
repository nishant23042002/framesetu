import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

/**
 * Helpers for the sign-in tests. They talk to the LOCAL Supabase stack with the server key (from
 * web/.env.local) to read the codes the app wrote to the dev outbox, make staff accounts, and reset the
 * sign-in rate limits. They refuse to run against anything that is not on this computer.
 */
function loadEnv(): Record<string, string> {
  const path = join(process.cwd(), ".env.local");
  const env: Record<string, string> = {};
  if (existsSync(path)) {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const i = line.indexOf("=");
      if (i > 0) env[line.slice(0, i)] = line.slice(i + 1);
    }
  }
  return { ...env, ...(process.env as Record<string, string>) };
}

const env = loadEnv();
export const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const HOOK_SECRET = env.SEND_SMS_HOOK_SECRET ?? "";
/** Mailpit, the fake inbox for the local stack's emails. */
export const MAILPIT_URL = "http://127.0.0.1:56324";

export function assertLocalStack(): void {
  const host = SUPABASE_URL ? new URL(SUPABASE_URL).hostname : "";
  if (!SERVICE_KEY || !["127.0.0.1", "localhost"].includes(host)) {
    throw new Error(
      "The sign-in tests need the local Supabase stack (run `pnpm db:start`, then `pnpm dev:setup`).",
    );
  }
}

async function rest(path: string, init: RequestInit = {}): Promise<Response> {
  assertLocalStack();
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
  });
}

/** A demo-shaped number nobody else uses: +91 0000 and six random digits. */
export function randomDemoNumber(): string {
  const six = String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
  return `+910000${six}`;
}

/** Digits the way Supabase Auth stores them ("910000123456"). */
export const authDigits = (e164: string) => e164.replace(/^\+/, "");

/** Forget the sign-in limits (codes per number, tries, codes per network address) for this local database. */
export async function resetOtpLimits(): Promise<void> {
  await rest("rate_limits?bucket=like.otp:*", { method: "DELETE" });
}

/** The id of a creator by the address of their page. */
export async function creatorIdBySlug(slug: string): Promise<string> {
  const rows = (await (await rest(`creators?slug=eq.${encodeURIComponent(slug)}&select=id`)).json()) as { id: string }[];
  if (!rows[0]) throw new Error(`No creator called ${slug}; load the demo data`);
  return rows[0].id;
}

/** One approved photo on a creator's page (no picture file: only the row the page is built from). */
export async function addApprovedPhoto(creatorId: string): Promise<string> {
  const res = await rest("portfolio_items", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({ creator_id: creatorId, moderation_status: "approved", alt_text: "E2E reported photo" }),
  });
  if (!res.ok) throw new Error(`Could not add the test photo: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { id: string }[])[0]!.id;
}

export async function deletePhoto(id: string): Promise<void> {
  await rest(`portfolio_items?id=eq.${id}`, { method: "DELETE" });
}

export async function reportsAbout(targetId: string): Promise<{ reason: string; details: string | null; reporter_contact: string | null; status: string }[]> {
  return (await rest(`reports?target_id=eq.${targetId}&select=reason,details,reporter_contact,status`)).json();
}

/** Forgets the count of reports about one page or photo, so repeated test runs start clean. */
export async function resetReportLimit(targetId: string): Promise<void> {
  await rest(`rate_limits?bucket=eq.report:target:${targetId}`, { method: "DELETE" });
}

export async function setRateLimitCount(bucket: string, count: number): Promise<void> {
  const windowStart = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000).toISOString();
  await rest("rate_limits", {
    method: "POST",
    headers: { prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ bucket, window_start: windowStart, count }),
  });
}

/** The newest code written for a number or email, waiting a few seconds for it to appear. */
export async function latestCode(recipient: string, after = 0): Promise<string> {
  let code = "";
  await expect
    .poll(
      async () => {
        const res = await rest(
          `dev_outbox?recipient=eq.${encodeURIComponent(recipient)}&select=code,created_at&order=created_at.desc&limit=1`,
        );
        const rows = (await res.json()) as Array<{ code: string; created_at: string }>;
        const row = rows[0];
        if (row && Date.parse(row.created_at) >= after) code = row.code;
        return code;
      },
      { message: `a code for ${recipient} in the dev outbox`, timeout: 30_000 },
    )
    .not.toBe("");
  return code;
}

export async function outboxCount(recipient: string): Promise<number> {
  const res = await rest(`dev_outbox?recipient=eq.${encodeURIComponent(recipient)}&select=id`);
  return ((await res.json()) as unknown[]).length;
}

/** A staff account with a phone that works, made through the Auth admin API, with the given roles. */
export async function createStaffUser(phone: string, roles: string[]): Promise<string> {
  assertLocalStack();
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ phone: authDigits(phone), phone_confirm: true }),
  });
  const body = (await res.json()) as { id?: string; msg?: string };
  if (!res.ok || !body.id)
    throw new Error(`Could not create the test staff user: ${res.status} ${body.msg ?? ""}`);
  for (const role of roles) {
    const r = await rest("user_roles", { method: "POST", body: JSON.stringify({ user_id: body.id, role }) });
    if (!r.ok) throw new Error(`Could not give the role ${role}: ${await r.text()}`);
  }
  return body.id;
}

export async function profileByPhone(e164: string) {
  const res = await rest(`profiles?phone_e164=eq.${encodeURIComponent(e164)}&select=*`);
  return ((await res.json()) as Array<Record<string, unknown>>)[0];
}

export async function profileByEmail(email: string) {
  const res = await rest(`profiles?email=eq.${encodeURIComponent(email)}&select=*`);
  return ((await res.json()) as Array<Record<string, unknown>>)[0];
}

/** The newest email in Mailpit for an address, and the 6-digit code in it. */
export async function latestEmailCode(address: string): Promise<string> {
  let code = "";
  await expect
    .poll(
      async () => {
        const list = await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`);
        const messages = ((await list.json()) as { messages?: Array<{ ID: string }> }).messages ?? [];
        const first = messages[0];
        if (!first) return "";
        const detail = (await (await fetch(`${MAILPIT_URL}/api/v1/message/${first.ID}`)).json()) as {
          Text?: string;
          HTML?: string;
        };
        code = /\b(\d{6})\b/.exec(`${detail.Text ?? ""} ${detail.HTML ?? ""}`)?.[1] ?? "";
        return code;
      },
      { message: `an email code for ${address} in Mailpit`, timeout: 20_000 },
    )
    .not.toBe("");
  return code;
}

/** Open the sign-in modal through its address. The dialog only shows once the page is live, so waiting for it is waiting for the page. */
export async function openSignIn(page: Page, url = "/sign-in"): Promise<void> {
  await page.goto(url);
  await expect(page.getByRole("dialog")).toBeVisible();
}

/** Runs in the page: a style that is not part of the document, so nothing the app renders is touched. */
function hideHelperNow() {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync("aside.dt { display: none !important; }");
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

/** Keeps the development helper out of the way on every page of a long journey. */
export async function hideDevHelper(page: Page): Promise<void> {
  await page.addInitScript(hideHelperNow);
}

/** Fill the first step of the sign-in form and press Get code. */
export async function askForCode(page: Page, phoneInput: string): Promise<void> {
  await openSignIn(page);
  await page.getByLabel("Mobile number").fill(phoneInput);
  await page.getByRole("button", { name: "Get code" }).click();
  await expect(page.getByLabel("6-digit code")).toBeVisible({ timeout: 20_000 });
}

/** Type the code (a full one is sent by itself), then wait for the server's answer. */
export async function enterCode(page: Page, code: string): Promise<void> {
  // The development helper pops open when any test's code arrives, and on a narrow phone it covers the form.
  // Hidden only until the next page load; tests that use the helper open it on a later page.
  await page.evaluate(hideHelperNow);
  const answered = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined,
  );
  await page.getByLabel("6-digit code").fill(code);
  await answered;
  // The page shows "Verifying…" until the answer has been drawn; the form is reset at the same moment.
  await expect(page.getByRole("button", { name: "Verifying…" })).toHaveCount(0);
}

/**
 * A draft creator profile for an existing sign-in account, with a category, a service, a place and the
 * public details already filled in, so a test can go straight to email, photos and approval.
 */
export async function createCreatorProfile(userId: string, business: string): Promise<{ id: string; slug: string }> {
  const slug = `${business.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).slice(2, 6)}`;
  const made = await rest("creators?select=id", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({
      user_id: userId,
      type: "individual",
      business_name: business,
      slug,
      tagline: "Candid weddings",
      about: "A test creator page.",
      public_details: { bases: ["Alibag"], areas: ["D:Raigad"], since: "2020", price: { text: "10k", unit: "per event", quoteOnly: false } },
      private_details: { owner: "Test Owner", phones: [{ number: "9000000009", call: true, whatsapp: true }] },
    }),
  });
  const [row] = (await made.json()) as Array<{ id: string }>;
  if (!made.ok || !row) throw new Error(`Could not create the test creator: ${made.status}`);
  const one = async (table: string, query: string) => ((await (await rest(`${table}?${query}&select=id`)).json()) as Array<{ id: string }>)[0]!.id;
  const cat = await one("categories", "slug=eq.photography");
  const svc = await one("services", "slug=eq.wedding-photography");
  const loc = await one("locations", "slug=eq.alibag");
  await rest("creator_categories", { method: "POST", body: JSON.stringify({ creator_id: row.id, category_id: cat }) });
  await rest("creator_services", { method: "POST", body: JSON.stringify({ creator_id: row.id, service_id: svc }) });
  await rest("creator_areas", { method: "POST", body: JSON.stringify({ creator_id: row.id, location_id: loc, is_primary: true }) });
  return { id: row.id, slug };
}

/** Removes a test creator (and, by cascade, their categories, places and photo rows) so tests leave the local site as they found it. */
export async function deleteCreatorProfile(creatorId: string): Promise<void> {
  await rest(`creators?id=eq.${creatorId}`, { method: "DELETE" });
}

/** Removes every application of one person (a test cleaning up its own). */
export async function deleteApplicationsOf(userId: string): Promise<void> {
  await rest(`creator_applications?user_id=eq.${userId}`, { method: "DELETE" });
}

/** Removes the applications a test made (they hold the sample phone number), so the local review queue stays clean. */
export async function deleteSampleApplications(): Promise<void> {
  await rest("creator_applications?contact_phone=eq.%2B919000000001", { method: "DELETE" });
}

/** An application already decided (declined, say), for a person who exists. Remove it afterwards with deleteApplicationsOf(). */
export async function createApplication(userId: string, status: "declined" | "submitted" | "changes_requested", note: string | null): Promise<void> {
  const made = await rest("creator_applications", {
    method: "POST",
    body: JSON.stringify({
      user_id: userId,
      status,
      business_name: "Sample Studio",
      contact_name: "Sample Owner",
      crafts: ["photography"],
      // Its own number, so the shared sample-number cleanup of other tests (they run in parallel) never deletes it.
      contact_phone: `+9190001${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`,
      payload: {},
      rights_declared_at: new Date().toISOString(),
      decision_note: note,
    }),
  });
  if (!made.ok) throw new Error(`Could not create the test application: ${made.status} ${await made.text()}`);
}

/** Sign in on the team's own page (/admin/login): number, code, and the page opens the console by itself. */
export async function signInAt(page: Page, path: string, phone: string): Promise<void> {
  const before = Date.now() - 1000;
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByRole("button", { name: "Get code" }).click();
  await expect(page.getByLabel("6-digit code")).toBeVisible({ timeout: 20_000 });
  await enterCode(page, await latestCode(phone, before));
}

/** A new team or customer account on a number nobody has used (tries again if a random number was already taken). */
export async function freshAccount(roles: string[]): Promise<{ phone: string; id: string }> {
  for (let i = 0; i < 6; i++) {
    const phone = randomDemoNumber();
    try {
      return { phone, id: await createStaffUser(phone, roles) };
    } catch (e) {
      if (!String(e).includes("already registered")) throw e;
    }
  }
  throw new Error("Could not find a free test number");
}

/** Sets a test creator's status directly (the server key is not bound by the status steps people must follow). */
export async function setCreatorStatus(creatorId: string, status: "draft" | "pending" | "approved"): Promise<void> {
  const res = await rest(`creators?id=eq.${creatorId}`, { method: "PATCH", body: JSON.stringify({ status }) });
  if (!res.ok) throw new Error(`Could not set the creator's status: ${res.status} ${await res.text()}`);
}

export async function creatorIdOfUser(userId: string): Promise<string | null> {
  const res = await rest(`creators?user_id=eq.${userId}&select=id`);
  return ((await res.json()) as Array<{ id: string }>)[0]?.id ?? null;
}

/** A complaint about a test creator's page. The website has no report form yet, so the test writes the row. */
export async function createReport(creatorId: string, reason: string): Promise<void> {
  const res = await rest("reports", { method: "POST", body: JSON.stringify({ target_type: "creator", target_id: creatorId, reason }) });
  if (!res.ok) throw new Error(`Could not create the test report: ${res.status} ${await res.text()}`);
}

export async function deleteReportsAbout(creatorId: string): Promise<void> {
  await rest(`reports?target_id=eq.${creatorId}`, { method: "DELETE" });
}

export async function deleteStylesNamedLike(prefix: string): Promise<void> {
  await rest(`styles?name->>en=like.${encodeURIComponent(prefix)}*`, { method: "DELETE" });
}

/**
 * Makes a person's sign-in look this many minutes old, so the team console asks for a new code without the test
 * having to wait. Only the local database's container, and only an id this run made.
 */
export function ageSignIn(userId: string, minutes: number): void {
  assertLocalStack();
  if (!/^[0-9a-f-]{36}$/.test(userId) || !Number.isInteger(minutes)) throw new Error("Unexpected id or age");
  const sql = `update auth.users set last_sign_in_at = now() - interval '${minutes} minutes' where id = '${userId}'`;
  execFileSync("docker", ["exec", "supabase_db_framesetu", "psql", "-U", "postgres", "-d", "postgres", "-c", sql], { stdio: "ignore" });
}

/** A team account that has only an email address (the way in while text messages are off). */
export async function createEmailStaff(email: string, roles: string[]): Promise<string> {
  assertLocalStack();
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ email, email_confirm: true }),
  });
  const body = (await res.json()) as { id?: string; msg?: string };
  if (!res.ok || !body.id) throw new Error(`Could not create the test team member: ${res.status} ${body.msg ?? ""}`);
  for (const role of roles) {
    const r = await rest("user_roles", { method: "POST", body: JSON.stringify({ user_id: body.id, role }) });
    if (!r.ok) throw new Error(`Could not give the role ${role}: ${await r.text()}`);
  }
  return body.id;
}
