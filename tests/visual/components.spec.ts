import { expect, test } from "@playwright/test";
import { registry } from "../../registry/index";
import { hasTheme, themes } from "../../lib/themes";

/** Light, dark, rounded and square: enough to catch most token regressions without 400 screenshots. */
const DEFAULT_THEMES = ["soft", "soft-night", "cobalt", "shifu"].filter(hasTheme);
const wanted = process.env.VISUAL_THEMES;
const themeSlugs =
  wanted === "all" ? themes.map((t) => t.slug) : wanted ? wanted.split(",").map((s) => s.trim()) : DEFAULT_THEMES;

const FIXED_TIME = new Date("2026-01-15T10:00:00Z");

for (const slug of themeSlugs) {
  test.describe(slug, () => {
    for (const entry of registry) {
      test(entry.name, async ({ page }) => {
        // Freeze clocks so timers (thinking indicator) and dates render the same every run.
        await page.clock.install({ time: FIXED_TIME });
        await page.addInitScript((theme) => window.localStorage.setItem("sd-preview-theme-v2", theme), slug);

        const res = await page.goto(`/components/${entry.name}`);
        // While recording a baseline from the base branch, components added by the PR don't exist yet.
        test.skip(res?.status() === 404, "not on this build");

        const preview = page.locator(`[data-theme="${slug}"]`).first();
        await expect(preview).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await page.clock.pauseAt(new Date(FIXED_TIME.getTime() + 2_000));

        await expect(preview).toHaveScreenshot(`${slug}/${entry.name}.png`);
      });
    }
  });
}
