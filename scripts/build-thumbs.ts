/**
 * Draws the gallery thumbnails: public/thumbs/<theme>/<component>.webp, one per
 * component in each featured theme (see featuredThemes in lib/themes.ts).
 *
 *   npm run build && npm start &     # or point THUMBS_URL at a running build
 *   npm run thumbs                   # every component
 *   npm run thumbs -- button card    # just these
 *
 * The images are committed, because the host that builds the site has no browser.
 * Run it again when a component's look changes. tests/thumbs.test.ts fails if one is missing.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { registry, type RegistryEntry } from "../registry/index";
import { featuredThemes } from "../lib/themes";

const BASE = process.env.THUMBS_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "../public/thumbs");
const SIZE = { width: 800, height: 600 };
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");

const only = process.argv.slice(2);
const unknown = only.filter((n) => !registry.some((e) => e.name === n));
if (unknown.length) throw new Error(`Unknown components: ${unknown.join(", ")}`);
const entries = only.length ? registry.filter((e) => only.includes(e.name)) : registry;

/** Viewport widths to try for centred components, tightest first, so small parts aren't lost in space. */
const WIDTHS = [440, 560, 720, 880, 1040, 1200];

async function setWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: Math.round((width * SIZE.height) / SIZE.width) });
}

/** Picks the smallest viewport the whole demo fits in, or the widest if none does. */
async function frame(page: Page, entry: RegistryEntry) {
  if (entry.layout === "full") {
    await setWidth(page, 1280);
    // Centre short sections, like nav bars, instead of leaving them at the top of an empty frame.
    await page.evaluate(() => {
      const scope = document.querySelector<HTMLElement>("[data-theme]")!;
      const height = [...scope.children].reduce((h, el) => Math.max(h, el.getBoundingClientRect().bottom), 0);
      if (height < window.innerHeight * 0.6) Object.assign(scope.style, { display: "grid", alignContent: "center" });
    });
    return;
  }
  for (const width of WIDTHS) {
    await setWidth(page, width);
    const fits = await page.evaluate(() => {
      const root = document.documentElement;
      // Boards and tables scroll inside their own box, so look for those too.
      const clipped = [...document.querySelectorAll<HTMLElement>("body *")].some(
        (el) => el.scrollWidth > el.clientWidth + 4 && ["auto", "scroll"].includes(getComputedStyle(el).overflowX),
      );
      return !clipped && root.scrollHeight <= window.innerHeight && root.scrollWidth <= window.innerWidth;
    });
    if (fits) return;
  }
}

async function main() {
  const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : undefined);
  const jobs = featuredThemes.flatMap((theme) => entries.map((entry) => ({ theme: theme.slug, entry })));
  const total = jobs.length;
  for (const t of featuredThemes) mkdirSync(join(OUT, t.slug), { recursive: true });

  const worker = async () => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    // Fixed time, so dates and timers look the same on every run.
    await page.clock.install({ time: FIXED_TIME });
    const cdp = await context.newCDPSession(page);
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { theme, entry } = job;
      const res = await page.goto(`${BASE}/embed/${entry.name}?theme=${theme}`, { waitUntil: "load" });
      if (!res?.ok()) throw new Error(`${entry.name}: HTTP ${res?.status()}`);
      await page.locator(`[data-theme="${theme}"]`).first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.clock.runFor(2_000);
      // The Ready / Loading / Empty / Error switch is part of the demo, not the component.
      await page.evaluate(() => {
        for (const el of document.querySelectorAll<HTMLElement>("[role=tablist]"))
          if (el.textContent?.startsWith("ReadyLoading")) el.style.display = "none";
      });
      await frame(page, entry);
      await page.clock.runFor(500);
      const { width, height } = page.viewportSize()!;
      // Playwright only writes PNG and JPEG, so ask Chromium for WebP directly.
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "webp",
        quality: 82,
        clip: { x: 0, y: 0, width, height, scale: SIZE.width / width },
      });
      writeFileSync(join(OUT, theme, `${entry.name}.webp`), Buffer.from(shot.data, "base64"));
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: Number(process.env.THUMBS_CONCURRENCY ?? 4) }, worker));
  await browser.close();

  // Drop images for components and themes that no longer exist.
  const names = new Set(registry.map((e) => `${e.name}.webp`));
  for (const dir of readdirSync(OUT)) {
    if (!featuredThemes.some((t) => t.slug === dir)) rmSync(join(OUT, dir), { recursive: true });
    else for (const file of readdirSync(join(OUT, dir))) if (!names.has(file)) rmSync(join(OUT, dir, file));
  }
  console.log(`thumbs: ${total} images → public/thumbs`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
