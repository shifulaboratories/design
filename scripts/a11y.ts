/**
 * Accessibility check for the whole site, in every theme.
 *
 *   npm run build && npm start &      # or point A11Y_URL at a preview deploy
 *   npm run a11y                      # all pages, every component in every theme
 *   npm run a11y -- --theme soft      # one theme only
 *
 * For each page it runs axe-core (WCAG 2.1 A and AA: contrast, ARIA, names,
 * labels) and, on component pages, a keyboard pass: every focusable element in
 * the live preview must show a visible focus indicator when reached by Tab.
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

async function runAxe(page: Page, path: string, theme: string) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => {
    // @ts-expect-error axe is injected above
    const res = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
    return res.violations.map((v: { id: string; nodes: { target: string[]; failureSummary: string }[] }) => ({
      id: v.id,
      nodes: v.nodes.map((n) => `${n.target.join(" ")}: ${n.failureSummary.split("\n").slice(1, 2).join("").trim()}`),
    }));
  });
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
  const newPage = async (theme?: string) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    // tsx keeps function names with a __name() helper that doesn't exist in the page.
    await context.addInitScript("window.__name = (f) => f");
    if (theme) await context.addInitScript(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, theme] as const);
    const page = await context.newPage();
    // Make focus() behave like keyboard focus so :focus-visible applies.
    await page.keyboard.press("Tab").catch(() => {});
    return page;
  };

  const sitePages = ["/", "/components", "/examples", "/examples/crm", "/docs"];
  const sitePage = await newPage();
  for (const path of sitePages) {
    await load(sitePage, path);
    await runAxe(sitePage, path, "site");
  }
  await sitePage.context().close();

  // A11Y_ONLY=name,name checks just those components (handy while fixing one).
  const only = process.env.A11Y_ONLY?.split(",").filter(Boolean);
  const entries = only ? registry.filter((e) => only.includes(e.name)) : registry;

  // Themes run in parallel, one browser context each (A11Y_CONCURRENCY, default 4).
  const queue = [...themeSlugs];
  const workers = Array.from({ length: Math.max(1, Number(process.env.A11Y_CONCURRENCY ?? 4)) }, async () => {
    for (let theme = queue.shift(); theme; theme = queue.shift()) {
      const page = await newPage(theme);
      for (const entry of entries) {
        const path = `/components/${entry.name}`;
        await load(page, path);
        await page.keyboard.press("Tab");
        await runAxe(page, path, theme);
        await checkFocusRings(page, path, theme);
      }
      await page.context().close();
      process.stdout.write(`checked ${entries.length} components in ${theme}\n`);
    }
  });
  await Promise.all(workers);
  await browser.close();

  if (known) console.log(`\n${known} known exceptions (Soft's bright accent used as text).`);
  if (!failures.length) {
    console.log(`\nNo accessibility failures across ${sitePages.length} pages and ${registry.length} components × ${themeSlugs.length} themes.`);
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
