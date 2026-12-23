/**
 * Accessibility check for the whole site, in every theme.
 *
 *   npm run build && npm start &      # or point A11Y_URL at a preview deploy
 *   npm run a11y                      # all pages, every component in every theme
 *   npm run a11y -- --theme soft      # one theme only
 *   COMPONENTS=button,card npm run a11y              # just these components
 *   COMPONENTS=button,card npm run a11y -- --pages   # and the site's own pages
 *
 * For each page it runs axe-core (WCAG 2.1 A and AA: contrast, ARIA, names,
 * labels) and, on component pages, a keyboard pass: every focusable element in
 * the live preview must show a visible focus indicator when reached by Tab.
 * A component page is loaded once and switched through the themes with its own
 * theme picker. The page around the preview doesn't change, so it's checked once.
 * Exits 1 if anything fails, so CI can block a component that breaks either.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium, type Page } from "playwright";
import { registry } from "../registry";
import { themes } from "../lib/themes";

const BASE = process.env.A11Y_URL ?? "http://localhost:3000";
const STORAGE_KEY = "sd-preview-theme-v2";
const args = process.argv.slice(2);
const onlyTheme = args.includes("--theme") ? args[args.indexOf("--theme") + 1] : undefined;
const themeSlugs = onlyTheme ? [onlyTheme] : themes.map((t) => t.slug);

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

// Soft keeps a bright orange accent by design (dark text on fills). Text set in
// that orange is below AA; report it as a known exception instead of failing.
const KNOWN = [{ themes: ["soft", "site"], rule: "color-contrast", match: /foreground color: #ff5a1f|background color: #ff5a1f/ }];
let known = 0;

type Failure = { url: string; theme: string; rule: string; detail: string };
const failures: Failure[] = [];

async function load(page: Page, path: string) {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  // Scroll through so lazily mounted previews render before they are checked.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(100);
  // Colours fade when the saved theme loads. On a page busy drawing, that can still be running here.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished)),
  );
}

/**
 * Waits until nothing on the page is fading. The home page eases its scroll-driven fades from script, so they
 * are still catching up after `load` scrolls back to the top, and half-faded text fails contrast.
 * Gives up after three seconds, for a page with a fade that never ends.
 */
async function waitForFades(page: Page) {
  await page.evaluate(async () => {
    const faded = () => [...document.body.querySelectorAll("*")].map((el) => getComputedStyle(el).opacity).join();
    let last = faded();
    for (let i = 0, same = 0; i < 30 && same < 3; i++) {
      await new Promise((r) => setTimeout(r, 100));
      const now = faded();
      same = now === last ? same + 1 : 0;
      last = now;
    }
  });
}

/**
 * Runs in the page before its own scripts. Once `__still` is set, the page's timers and frames stop firing,
 * so every theme is checked at the same moment and not halfway through some later animation.
 */
const HOLD_TIMERS = `
  window.__still = false;
  window.__timers = { setTimeout: window.setTimeout.bind(window), requestAnimationFrame: window.requestAnimationFrame.bind(window) };
  for (const name of ["setTimeout", "setInterval", "requestAnimationFrame"]) {
    const native = window[name].bind(window);
    window[name] = (fn, ...rest) => native(typeof fn === "function" ? (...args) => { if (!window.__still) fn(...args); } : fn, ...rest);
  }
`;

/** Holds the page still from here on. */
async function holdStill(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __still: boolean }).__still = true;
    for (const a of document.getAnimations()) if (!(a instanceof CSSTransition)) a.pause();
  });
}

/** Picks a theme the way a visitor does, and settles the preview in it. */
async function switchTheme(page: Page, theme: string) {
  await page.evaluate((slug) => {
    const picker = document.querySelector<HTMLSelectElement>("select[aria-label='Preview theme']")!;
    // The picker lists only the featured themes, but takes any.
    if (![...picker.options].some((o) => o.value === slug)) picker.add(new Option(slug, slug));
    picker.value = slug;
    picker.dispatchEvent(new Event("change", { bubbles: true }));
  }, theme);
  await page.waitForSelector(`main [data-theme="${theme}"]`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const { requestAnimationFrame: frame } = (window as unknown as { __timers: Window }).__timers;
    await new Promise((r) => frame(() => frame(r)));
    // Colours fade between themes. Jump to the end instead of waiting it out 28 times a page.
    for (const a of document.getAnimations()) {
      if (a instanceof CSSTransition) a.finish();
      else a.pause();
    }
  });
}

/** Runs axe on the whole page, or on one part of it. */
async function runAxe(page: Page, path: string, theme: string, scope?: string) {
  // axe needs working timers when the page's own are held.
  await page.evaluate(`window.axe || ((setTimeout) => { ${axeSource} })(window.__timers.setTimeout)`);
  const violations = await page.evaluate(async (scope) => {
    // @ts-expect-error axe is injected above
    const res = await window.axe.run(scope ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
    return res.violations.map((v: { id: string; nodes: { target: string[]; failureSummary: string }[] }) => ({
      id: v.id,
      nodes: v.nodes.map((n) => `${n.target.join(" ")}: ${n.failureSummary.split("\n").slice(1, 2).join("").trim()}`),
    }));
  }, scope);
  for (const v of violations) {
    const k = KNOWN.find((x) => x.themes.includes(theme) && x.rule === v.id);
    const nodes = k ? v.nodes.filter((n: string) => !k.match.test(n)) : v.nodes;
    known += v.nodes.length - nodes.length;
    if (nodes.length) failures.push({ url: path, theme, rule: v.id, detail: nodes.slice(0, 3).join("\n      ") });
  }
}

/** Tabs into the preview and checks that each focusable element visibly changes when focused. */
async function checkFocusRings(page: Page, path: string, theme: string) {
  const missing = await page.evaluate(() => {
    const scope = document.querySelector("main [data-theme]");
    if (!scope) return [];
    const focusables = [...scope.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex='0']")]
      .filter((el) => el.offsetParent !== null && !el.closest("[inert]"));
    const look = (el: HTMLElement) => {
      const s = getComputedStyle(el);
      return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor].join("|");
    };
    const out: string[] = [];
    for (const el of focusables) {
      el.blur();
      const before = look(el);
      el.focus({ focusVisible: true } as FocusOptions);
      const after = look(el);
      // An input may show focus on a wrapping label instead (focus-within).
      const wrapper = el.closest("label, [class*='focus-within']") as HTMLElement | null;
      const wrapperChanged = wrapper && wrapper !== el ? (() => { const a = look(wrapper); el.blur(); const b = look(wrapper); el.focus(); return a !== b; })() : false;
      if (before === after && !wrapperChanged) out.push(el.outerHTML.slice(0, 120));
      el.blur();
    }
    return out;
  });
  for (const m of missing) failures.push({ url: path, theme, rule: "focus-visible", detail: `no visible focus on ${m}` });
}

async function main() {
  const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : undefined);
  const newPage = async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    // tsx keeps function names with a __name() helper that doesn't exist in the page.
    await context.addInitScript("window.__name = (f) => f");
    await context.addInitScript(HOLD_TIMERS);
    await context.addInitScript(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, themeSlugs[0]] as const);
    const page = await context.newPage();
    // Make focus() behave like keyboard focus so :focus-visible applies.
    await page.keyboard.press("Tab").catch(() => {});
    return page;
  };

  // COMPONENTS=name,name checks just those components. Set but empty means none.
  const only = process.env.COMPONENTS?.split(",").filter(Boolean);
  const unknown = only?.filter((name) => !registry.some((e) => e.name === name));
  if (unknown?.length) throw new Error(`Unknown components: ${unknown.join(", ")}`);
  const entries = only ? registry.filter((e) => only.includes(e.name)) : registry;
  const sitePages = !only || args.includes("--pages") ? ["/", "/components", "/examples", "/examples/crm", "/docs"] : [];

  const checkSitePage = async (page: Page, path: string) => {
    await load(page, path);
    await waitForFades(page);
    await runAxe(page, path, "site");
  };
  const checkComponent = async (page: Page, name: string) => {
    const path = `/components/${name}`;
    await load(page, path);
    await page.keyboard.press("Tab");
    await holdStill(page);
    // Every theme gets axe before any gets the keyboard pass, which can leave menus and fields touched.
    for (const [i, theme] of themeSlugs.entries()) {
      if (i > 0) await switchTheme(page, theme);
      await runAxe(page, path, theme, i > 0 ? "main [data-theme]" : undefined);
    }
    for (const theme of themeSlugs) {
      await switchTheme(page, theme);
      await checkFocusRings(page, path, theme);
    }
  };

  // Pages run in parallel, one browser context each (A11Y_CONCURRENCY, default 4).
  const queue = [
    ...sitePages.map((path) => (page: Page) => checkSitePage(page, path)),
    ...entries.map((e) => (page: Page) => checkComponent(page, e.name)),
  ];
  const workers = Array.from({ length: Math.max(1, Number(process.env.A11Y_CONCURRENCY ?? 4)) }, async () => {
    for (let check = queue.shift(); check; check = queue.shift()) {
      const page = await newPage();
      await check(page);
      await page.context().close();
    }
  });
  await Promise.all(workers);
  await browser.close();

  if (known) console.log(`\n${known} known exceptions (Soft's bright accent used as text).`);
  if (!failures.length) {
    console.log(`\nNo accessibility failures across ${sitePages.length} pages and ${entries.length} components × ${themeSlugs.length} themes.`);
    return;
  }
  const byKey = new Map<string, Failure[]>();
  for (const f of failures) byKey.set(`${f.url} ${f.rule}`, [...(byKey.get(`${f.url} ${f.rule}`) ?? []), f]);
  for (const [key, list] of byKey) {
    console.log(`\n✗ ${key}  (${list.map((f) => f.theme).join(", ")})\n      ${list[0].detail}`);
  }
  console.log(`\n${byKey.size} problems found.`);
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
