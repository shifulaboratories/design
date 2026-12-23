import { expect, test, type Page } from "@playwright/test";
import { registry } from "../../registry/index";
import { isServed } from "../pages";

/**
 * Smoke tests: every key route loads, renders a heading, logs no errors and fits a phone screen.
 * Run against a production build: `npm run build && npm run smoke`.
 */
const PAGES = [
  "/",
  "/components",
  "/components/button",
  "/components/deal-pipeline",
  "/components/invoice-table",
  "/examples",
  "/examples/crm",
  "/examples/client-portal",
  "/examples/landing-page",
  "/docs",
  "/test",
].filter(isServed);

/** Collects uncaught errors, console errors and failed same-origin requests while a page loads. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(new URL(page.url() || "http://x").origin)) problems.push(`HTTP ${r.status()} ${r.url()}`);
  });
  return problems;
}

for (const path of PAGES) {
  test(`desktop ${path}`, async ({ page }) => {
    const problems = watch(page);
    const res = await page.goto(path, { waitUntil: "networkidle" });
    expect(res?.status(), "status").toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    expect(problems).toEqual([]);
  });

  test(`phone ${path}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const problems = watch(page);
    await page.goto(path, { waitUntil: "networkidle" });
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll, "page scrolls sideways on a 375px phone").toBeLessThanOrEqual(client);
    expect(problems).toEqual([]);
    await ctx.close();
  });
}

test("every header and footer link resolves", async ({ page, request }) => {
  await page.goto("/");
  const hrefs = await page.$$eval("header a[href], footer a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));
  const internal = [...new Set(hrefs.filter((h) => h.startsWith("/")).map((h) => h.split("#")[0]))];
  expect(internal.length).toBeGreaterThanOrEqual(3);
  for (const href of internal) {
    const res = await request.get(href);
    expect(res.status(), href).toBeLessThan(400);
  }
});

test("machine-readable endpoints respond", async ({ request }) => {
  const manifest = await request.get("/r/manifest.json");
  expect(manifest.status()).toBe(200);
  const body = await manifest.json();
  expect(body.themes.length).toBeGreaterThan(0);
  expect((await request.get(`/r/${registry[0].name}.json`)).status()).toBe(200);
  for (const path of ["/sitemap.xml", "/robots.txt", "/llms.txt"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("unknown routes return the 404 page", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1").first()).toBeVisible();
});

test("old pages redirect to where their content lives now", async ({ request }) => {
  for (const [from, to] of [
    ["/templates/crm", "/examples/crm"],
    ["/recipes/landing-page", "/examples/landing-page"],
    ["/showcase", "/examples"],
    ["/resources", "/docs"],
    ["/guides/make-your-own-theme", "/docs#new-theme"],
    ["/themes", "/components"],
    ["/kit", "/components?category=saved"],
  ]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers().location, from).toBe(to);
  }
});
