import { defineConfig, devices } from "@playwright/test";

/**
 * Visual snapshot tests: every component preview, in a few themes.
 *
 * Baselines are not committed. CI builds the PR's base branch, records its screenshots as the
 * baseline (--update-snapshots=all), then builds the PR and compares. A component that only exists
 * in the PR gets a fresh baseline and passes. See CONTRIBUTING.md, "Visual tests".
 *
 *   npm run build
 *   npm run visual:baseline     # record from the current build
 *   (change something, npm run build)
 *   npm run visual              # compare
 *
 * VISUAL_THEMES=all (or a comma list of slugs) widens the theme set.
 * VISUAL_BASE_URL points at an already running server instead of starting `next start`.
 *
 * The "smoke" project (tests/smoke) checks key routes load cleanly and fit a phone: `npm run smoke`.
 */
const port = Number(process.env.VISUAL_PORT ?? 3100);
const baseURL = process.env.VISUAL_BASE_URL ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "tests",
  snapshotPathTemplate: `${process.env.VISUAL_SNAPSHOT_DIR ?? ".visual/baseline"}/{arg}{ext}`,
  outputDir: ".visual/results",
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { outputFolder: ".visual/report", open: "never" }]] : "list",
  updateSnapshots: "missing",
  expect: {
    toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", maxDiffPixels: 40, threshold: 0.15 },
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    colorScheme: "light",
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    // Screenshot comparison against the base branch (see above).
    { name: "visual", testDir: "tests/visual" },
    // Route smoke tests: status, errors, phone overflow. `npm run smoke`.
    { name: "smoke", testDir: "tests/smoke", retries: 0 },
  ],
  webServer: process.env.VISUAL_BASE_URL
    ? undefined
    : { command: `npx next start -p ${port}`, url: baseURL, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
