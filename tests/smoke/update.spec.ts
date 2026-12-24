import { expect, test, type Page } from "@playwright/test";

/**
 * While a new version goes live, some of its files can be missing for a while (lib/missing-files.ts).
 * The page has to stay on screen and start working once they arrive.
 */
const FILES = "**/_next/static/chunks/**";

/** Answers with a 404 for the matching files until `ms` after the first request. */
async function missingFor(page: Page, ms: number, match: RegExp) {
  let first = 0;
  let missed = 0;
  await page.route(FILES, (route) => {
    if (!match.test(route.request().url())) return route.continue();
    first ||= Date.now();
    if (Date.now() - first > ms) return route.continue();
    missed++;
    return route.fulfill({ status: 404, contentType: "text/html", body: "<h1>404</h1>", headers: { "cache-control": "no-store" } });
  });
  return () => missed;
}

async function expectWorking(page: Page) {
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 25_000 });
}

for (const [what, match] of [["scripts", /\.js/], ["styles", /\.css/], ["files", /./]] as const) {
  test(`a page survives missing ${what} during an update`, async ({ page }) => {
    const missed = await missingFor(page, 6_000, match);
    await page.goto("/components", { waitUntil: "commit" });
    await page.waitForTimeout(4_500);
    await expect(page.getByText(/This page couldn.t load/)).toHaveCount(0);
    await expect(page.locator("h1").first()).toBeVisible();
    await expectWorking(page);
    expect(missed()).toBeGreaterThan(0);
    await expect(page.locator("header").first(), "styles arrived").toHaveCSS("position", "sticky", { timeout: 10_000 });
  });
}

test("moving to another page survives missing files", async ({ page }) => {
  await page.goto("/docs", { waitUntil: "networkidle" });
  const missed = await missingFor(page, 5_000, /./);
  await page.getByRole("navigation", { name: "Site" }).getByRole("link", { name: "Components" }).click();
  await expect(page).toHaveURL(/\/components$/, { timeout: 20_000 });
  await expect(page.getByText(/This page couldn.t load/)).toHaveCount(0);
  await expectWorking(page);
  expect(missed()).toBeGreaterThan(0);
});
