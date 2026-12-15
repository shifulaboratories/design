import { expect, test, type Page } from "@playwright/test";

/**
 * Smoke tests: every key route loads, renders a heading, logs no errors and fits a phone screen.
 * Run against a production build: `npm run build && npm run smoke`.
 */
const PAGES = [
  "/",
  "/components",
  "/components/button",
  "/components/pipeline-board",
  "/components/invoice-table",
  "/templates",
  "/templates/crm",
  "/templates/client-portal",
  "/themes",
  "/showcase",
  "/showcase/crm",
  "/recipes",
  "/recipes/landing-page",
  "/playbooks",
  "/playbooks/plumbing-crm",
  "/guides",
  "/guides/make-your-own-theme",
  "/tools",
  "/tools/roi-calculator",
  "/tools/stack-audit",
  "/docs",
  "/resources",
  "/changelog",
  "/kit",
];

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
  expect(internal.length).toBeGreaterThan(5);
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
  expect((await request.get("/r/button.json")).status()).toBe(200);
  const rss = await request.get("/changelog/rss.xml");
  expect(rss.status()).toBe(200);
  expect(await rss.text()).toContain("<rss");
  for (const path of ["/sitemap.xml", "/robots.txt", "/llms.txt"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("unknown routes return the 404 page", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1").first()).toBeVisible();
});
