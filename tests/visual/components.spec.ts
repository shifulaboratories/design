import { expect, test } from "@playwright/test";
import { registry } from "../../registry/index";
import { themes } from "../../lib/themes";

/** Light, dark, rounded and square: enough to catch most token regressions without 400 screenshots. */
const DEFAULT_THEMES = ["soft", "soft-night", "cobalt", "shifu"];
const wanted = process.env.VISUAL_THEMES;
const themeSlugs =
  wanted === "all" ? themes.map((t) => t.slug) : wanted ? wanted.split(",").map((s) => s.trim()) : DEFAULT_THEMES;

// COMPONENTS=name,name checks just those components. Set but empty means none.
const only = process.env.COMPONENTS?.split(",").filter(Boolean);
const entries = only ? registry.filter((e) => only.includes(e.name)) : registry;

const FIXED_TIME = new Date("2026-01-15T10:00:00Z");

for (const slug of themeSlugs) {
  test.describe(slug, () => {
    for (const entry of entries) {
      test(entry.name, async ({ page }) => {
        // Freeze clocks so timers (thinking indicator) and dates render the same every run.
        await page.clock.install({ time: FIXED_TIME });
        await page.addInitScript((theme) => window.localStorage.setItem("sd-preview-theme-v2", theme), slug);

        const res = await page.goto(`/components/${entry.name}`);
        // While recording a baseline from the base branch, components added by the PR don't exist yet.
        test.skip(res?.status() === 404, "not on this build");

        const preview = page.locator(`[data-theme="${slug}"]`).first();
        await expect(preview).toBeVisible();
        // The site's sticky header covers the top of a tall preview. It isn't part of the component, so a new link in it isn't a change here.
        await page.addStyleTag({ content: `header:has(> div > nav[aria-label="Site"]) { visibility: hidden !important; }` });
        await page.evaluate(() => document.fonts.ready);
        // The demo must be running before the clock jumps, or anything it does on load happens after the jump and stays.
        await page.waitForFunction((theme) => {
          const demo = document.querySelector(`[data-theme="${theme}"] > :not(template, script, style)`);
          return demo && Object.keys(demo).some((key) => key.startsWith("__reactFiber"));
        }, slug);
        await page.evaluate(() => new Promise((done) => setTimeout(done, 50)));
        // Well past the real loading time: the clock can't go back, and WebGL scenes draw slowly on a busy runner.
        await page.clock.pauseAt(new Date(FIXED_TIME.getTime() + 10_000));

        // A running timer counts from hydration, not from navigation, so its last digit differs between runs.
        const timer = preview.getByRole("status").getByText(/^\d+\.\ds$/);
        await expect(preview).toHaveScreenshot(`${slug}/${entry.name}.png`, { mask: [timer] });
      });
    }
  });
}
