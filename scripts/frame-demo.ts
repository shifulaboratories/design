/** How a component's demo is framed in the gallery. Shared by the stills (build-thumbs.ts) and the clips (build-clips.ts). */
import type { Page } from "playwright";
import type { RegistryEntry } from "../registry/index";

/** The page's clock, so dates and timers look the same on every run. */
export const FIXED_TIME = new Date("2026-01-15T10:00:00Z");

/** Viewport widths to try for centred components, tightest first, so small parts aren't lost in space. */
const WIDTHS = [440, 560, 720, 880, 1040, 1200];

async function setWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: Math.round(width * 0.75) });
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

/** The Ready / Loading / Empty / Error switch is part of the demo, not the component. */
export async function hideStateSwitch(page: Page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLElement>("[role=tablist]"))
      if (el.textContent?.startsWith("ReadyLoading")) el.style.display = "none";
  });
}

/** Frames the demo for its still image: the smallest viewport it all fits in, or the widest if none does. */
export async function frame(page: Page, entry: RegistryEntry) {
  if (await drawScrolled(page)) return;
  const scene = page.locator("[class*='group/scene']").first();
  if (entry.layout === "full" && entry.tags?.includes("shader") && (await scene.count())) {
    // Shader backgrounds look right at any height, so let them fill the frame.
    await setWidth(page, 960);
    await scene.evaluate((el) => ((el as HTMLElement).style.minHeight = "100vh"));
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
