import { expect, test, type Page } from "@playwright/test";
import {
  addApprovedPhoto,
  assertLocalStack,
  creatorIdBySlug,
  deletePhoto,
  deleteReportsAbout,
  freshAccount,
  hideDevHelper,
  reportsAbout,
  resetReportLimit,
  signInAt,
} from "./support/supabase";

/**
 * A visitor who is not signed in reports a public page and a photo; the team finds both in the queue. Uses a
 * placeholder (demo) creator, which is public in the local stack. The phone and desktop runs happen at the same
 * time, so each has a creator of its own.
 */
const CREATORS = {
  phone: { slug: "konkan-lens-studio", name: "Konkan Lens Studio" },
  desktop: { slug: "sahyadri-frames", name: "Sahyadri Frames" },
};
const mine = () => CREATORS[test.info().project.name as keyof typeof CREATORS];
let creatorId = "";
let photoId = "";

test.describe.configure({ mode: "serial", timeout: 120_000 });
test.beforeAll(async () => {
  assertLocalStack();
  creatorId = await creatorIdBySlug(mine().slug);
  photoId = await addApprovedPhoto(creatorId);
});
test.afterAll(async () => {
  await deleteReportsAbout(creatorId);
  if (photoId) {
    await deleteReportsAbout(photoId);
    await deletePhoto(photoId);
  }
});

// Each run is its own visitor, so the per-visitor limit never carries over from an earlier run.
const visitor = () => `203.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": visitor() });
  await hideDevHelper(page);
  await resetReportLimit(creatorId);
  await resetReportLimit(photoId);
});

async function openPage(page: Page, theme: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
  await page.goto(`/creators/raigad/${mine().slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function send(page: Page, reason: string, details = "", contact = "") {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("What is wrong?").selectOption({ label: reason });
  await dialog.getByLabel("More details").fill(details);
  await dialog.getByLabel("Your phone or email (optional)").fill(contact);
  await dialog.getByRole("button", { name: "Send report" }).click();
}

const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

for (const theme of ["light", "dark"] as const) {
  test(`a visitor reports the page and a photo (${theme})`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    const mark = `E2E ${info.project.name} ${theme}`;

    await openPage(page, theme);
    await page.getByRole("button", { name: "Report this page" }).click();
    const dialog = page.getByRole("dialog");

    // Nothing is sent without a reason, and "Something else" needs a few words.
    await dialog.getByRole("button", { name: "Send report" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Choose what is wrong.");
    await send(page, "Something else");
    await expect(dialog.getByRole("alert")).toContainText("Add a few words");
    expect(await noSideScroll(page)).toBe(true);

    await send(page, "Something else", `${mark} page`, "someone@example.com");
    await expect(dialog.getByRole("heading", { name: "Report sent" })).toBeVisible();
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Report this page" })).toBeFocused();

    // A photo is reported from the viewer, which opens on top of the page.
    const more = page.getByRole("button", { name: /^See all \d+ photos$/ });
    if (await more.count()) await more.click();
    await page.locator(`[data-photo="${photoId}"]`).click();
    await page.getByRole("button", { name: "Report this photo" }).click();
    await send(page, "I am in a photo and did not agree", `${mark} photo`);
    await expect(page.getByRole("heading", { name: "Report sent" })).toBeVisible();
    // The first Escape closes the report, the second the photo.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { name: "Report sent" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    expect(await reportsAbout(creatorId)).toContainEqual({ reason: "Something else", details: `${mark} page`, reporter_contact: "someone@example.com", status: "open" });
    expect(await reportsAbout(photoId)).toContainEqual({ reason: "I am in a photo and did not agree", details: `${mark} photo`, reporter_contact: null, status: "open" });
    expect(errors).toEqual([]);
  });
}

test("a visitor can report a page from the report screen", async ({ page }, info) => {
  const mark = `E2E ${info.project.name} report screen`;
  await page.goto("/report");
  await page.getByLabel("Which page is it about?").selectOption({ label: mine().name });
  await page.getByLabel("What is wrong?").selectOption({ label: "Wrong or misleading information" });
  await page.getByLabel("More details").fill(mark);
  await page.getByRole("button", { name: "Send report" }).click();
  // The thank-you is in view, although the long form it replaced is gone.
  await expect(page.getByRole("heading", { name: "Report sent" })).toBeInViewport();
  expect(await noSideScroll(page)).toBe(true);
  expect(await reportsAbout(creatorId)).toContainEqual({ reason: "Wrong or misleading information", details: mark, reporter_contact: null, status: "open" });
});

test("the team sees the reports in the queue and closes one", async ({ page }, info) => {
  const staff = await freshAccount(["moderator"]);
  await signInAt(page, "/admin/login", staff.phone);
  await page.waitForURL(/\/admin$/);
  await page.goto("/admin/reports");
  const mark = `E2E ${info.project.name} light`;
  const about = page.locator("section", { hasText: `${mark} page` });
  await expect(about).toContainText(`About the page of ${mine().name}`);
  await expect(about).toContainText("From: someone@example.com");
  await expect(about.getByRole("link", { name: "View the public page" })).toBeVisible();
  await expect(page.locator("section", { hasText: `${mark} photo` })).toContainText(`About a photo of ${mine().name}`);
  expect(await noSideScroll(page)).toBe(true);

  await about.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.locator("section", { hasText: `${mark} page` })).toHaveCount(0);
});

test("one visitor cannot flood the queue", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the same server rule on every screen");
  await openPage(page, "light");
  for (let i = 1; i <= 6; i++) {
    await page.getByRole("button", { name: "Report this page" }).click();
    await send(page, "Wrong or misleading information", `E2E flood ${i}`);
    const dialog = page.getByRole("dialog");
    if (i <= 5) await expect(dialog.getByRole("heading", { name: "Report sent" })).toBeVisible();
    else await expect(dialog.getByRole("alert")).toContainText("Too many reports");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  expect((await reportsAbout(creatorId)).filter((r) => r.details?.startsWith("E2E flood"))).toHaveLength(5);
});
