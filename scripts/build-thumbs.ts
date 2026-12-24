/**
 * Draws the gallery thumbnails: public/thumbs/<theme>/<component>.webp, one per
 * component in each featured theme (see featuredThemes in lib/themes.ts), and
 * public/thumbs/examples/<slug>.webp, one per example page.
 *
 *   npm run build && npm start &     # or point THUMBS_URL at a running build
 *   npm run thumbs                   # every component
 *   npm run thumbs -- button card    # just these components
 *   npm run thumbs -- examples       # just the example pages
 *
 * The images are committed, because the host that builds the site has no browser.
 * Run it again when a component's look changes. tests/thumbs.test.ts fails if one is missing.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { registry, type RegistryEntry } from "../registry/index";
import { featuredThemes } from "../lib/themes";
import { templates } from "../registry/templates";
import { recipes } from "../registry/recipes/index";

const BASE = process.env.THUMBS_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "../public/thumbs");
const SIZE = { width: 800, height: 600 };
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");

const args = process.argv.slice(2);
const only = args.filter((a) => a !== "examples");
const withExamples = !only.length;
const withComponents = !args.length || only.length > 0;
const exampleSlugs = [...templates, ...recipes].map((x) => x.slug);
const unknown = only.filter((n) => !registry.some((e) => e.name === n));
if (unknown.length) throw new Error(`Unknown components: ${unknown.join(", ")}`);
const entries = only.length ? registry.filter((e) => only.includes(e.name)) : registry;

/** Viewport widths to try for centred components, tightest first, so small parts aren't lost in space. */
const WIDTHS = [440, 560, 720, 880, 1040, 1200];

async function setWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: Math.round((width * SIZE.height) / SIZE.width) });
}

/**
 * Scroll effects are drawn part way through, with motion on, because their first frame shows little.
 * The demo's scroll area says where: data-thumb-scroll="0.4" is 40% of the way down.
 */
async function drawScrolled(page: Page) {
  const area = page.locator("[data-thumb-scroll]").first();
  if (!(await area.count())) return false;
  await setWidth(page, 800);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.runFor(200);
  await area.evaluate((el) => {
    el.scrollTop = (el.scrollHeight - el.clientHeight) * Number((el as HTMLElement).dataset.thumbScroll);
  });
  // Step the clock in slices with real pauses between, so scroll events, React and WebGL set-up keep pace with it.
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(80);
    await page.clock.runFor(150);
  }
  // CSS transitions run on real time, not on the page's clock, so jump to where they end.
  await page.evaluate(() => {
    for (const a of document.getAnimations()) if (a instanceof CSSTransition) a.finish();
  });
  return true;
}

/** In registry/previews/<name>.json: click here (a selector, or fractions of the frame), then draw this many seconds later. */
type Poster = { click: string | [number, number]; after: number };

function posterOf(name: string): Poster | undefined {
  const file = join(__dirname, `../registry/previews/${name}.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { poster?: Poster }).poster : undefined;
}

/** Things that only come alive when you touch them are drawn a moment after a click, with motion on. */
async function drawPoster(page: Page, { click, after }: Poster) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Let the scene notice that it may move.
  await page.waitForTimeout(500);
  await page.clock.runFor(100);
  // Stop the clock, so a slow machine draws the same moment as a fast one.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1_000);
  await page.waitForTimeout(300);
  await page.clock.runFor(100);
  const { width, height } = page.viewportSize()!;
  if (typeof click === "string") await page.locator(click).first().click();
  else await page.mouse.click(click[0] * width, click[1] * height);
  for (let t = 0; t < after * 1000; t += 50) await page.clock.runFor(50);
}

/** Picks the smallest viewport the whole demo fits in, or the widest if none does. */
async function frame(page: Page, entry: RegistryEntry) {
  if (await drawScrolled(page)) return;
  if (entry.layout === "full" && entry.tags?.includes("shader")) {
    // Shader backgrounds look right at any height, so let them fill the frame.
    await setWidth(page, 960);
    await page.evaluate(() => (document.querySelector<HTMLElement>("[class*='group/scene'], [data-theme] section")!.style.minHeight = "100vh"));
    return;
  }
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

/** The top of each example page, 1200 × 750, in the theme it was built in. */
async function drawExamples(browser: Browser) {
  mkdirSync(join(OUT, "examples"), { recursive: true });
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 1600 } });
  const page = await context.newPage();
  await page.clock.install({ time: FIXED_TIME });
  const cdp = await context.newCDPSession(page);
  for (const slug of exampleSlugs) {
    const res = await page.goto(`${BASE}/examples/${slug}`, { waitUntil: "load" });
    if (!res?.ok()) throw new Error(`examples/${slug}: HTTP ${res?.status()}`);
    const scope = page.locator("main [data-theme]").first();
    await scope.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.clock.runFor(2_500);
    // Fill the frame when the page is shorter than it.
    await scope.evaluate((el) => (el.style.minHeight = `${el.clientWidth * 0.625}px`));
    const box = (await scope.boundingBox())!;
    const shot = await cdp.send("Page.captureScreenshot", {
      format: "webp",
      quality: 82,
      clip: { x: box.x, y: box.y, width: box.width, height: box.width * 0.625, scale: 1200 / box.width },
    });
    writeFileSync(join(OUT, "examples", `${slug}.webp`), Buffer.from(shot.data, "base64"));
  }
  await context.close();
}

async function main() {
  const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : undefined);
  const jobs = withComponents ? featuredThemes.flatMap((theme) => entries.map((entry) => ({ theme: theme.slug, entry }))) : [];
  const total = jobs.length + (withExamples ? exampleSlugs.length : 0);
  for (const t of featuredThemes) mkdirSync(join(OUT, t.slug), { recursive: true });

  const worker = async () => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    // Fixed time, so dates and timers look the same on every run.
    await page.clock.install({ time: FIXED_TIME });
    const cdp = await context.newCDPSession(page);
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { theme, entry } = job;
      await page.emulateMedia({ reducedMotion: "reduce" });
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
      const poster = posterOf(entry.name);
      if (poster) await drawPoster(page, poster);
      const { width, height } = page.viewportSize()!;
      // Playwright only writes PNG and JPEG, so ask Chromium for WebP directly.
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "webp",
        quality: 82,
        clip: { x: 0, y: 0, width, height, scale: SIZE.width / width },
      });
      writeFileSync(join(OUT, theme, `${entry.name}.webp`), Buffer.from(shot.data, "base64"));
      if (poster) await page.clock.resume();
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: Number(process.env.THUMBS_CONCURRENCY ?? 4) }, worker));
  if (withExamples) await drawExamples(browser);
  await browser.close();

  // Drop images for components and themes that no longer exist.
  const names = new Set(registry.map((e) => `${e.name}.webp`));
  for (const dir of readdirSync(OUT)) {
    if (dir === "examples") {
      for (const file of readdirSync(join(OUT, dir))) if (!exampleSlugs.includes(file.replace(".webp", ""))) rmSync(join(OUT, dir, file));
    } else if (!featuredThemes.some((t) => t.slug === dir)) rmSync(join(OUT, dir), { recursive: true });
    else for (const file of readdirSync(join(OUT, dir))) if (!names.has(file)) rmSync(join(OUT, dir, file));
  }
  console.log(`thumbs: ${total} images → public/thumbs`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
