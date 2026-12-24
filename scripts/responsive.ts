/**
 * Responsiveness check: every component, at every width it is likely to be given.
 *
 *   npm run build && npm start &               # or point RESPONSIVE_URL at a running build
 *   npm run responsive                         # every component
 *   npm run responsive -- hero data-grid       # just these
 *   npm run responsive -- examples             # just the example pages
 *   npm run responsive -- hero --shots         # also save a picture of each width to .visual/responsive
 *
 * COMPONENTS=hero,data-grid does the same as naming them. RESPONSIVE_CONCURRENCY sets how many pages run at once (4).
 *
 * Each demo is loaded once and put through five passes:
 *   slot   the window stays 1440px wide and the component's box goes from 280px to 1440px, the way a
 *          sidebar or a grid column squeezes it. Anything that asks the window for its size, instead of
 *          its own box, breaks here.
 *   phone  a real 320px and 390px touch screen
 *   text   the reader's text size turned up to 150%
 *   open   on the 320px phone, every menu, picker and panel opened in turn
 *   long   every label and sentence 40% longer, as in a translation or with real customer data
 *
 * Example pages are whole pages, so they get five window sizes instead.
 *
 * It fails on:
 *   spill     something sticks out of the side of the component
 *   box       text sticks out of its own box
 *   cut       text is cut off with no "…" and no way to scroll to it
 *   broken    a badge or pill split in two by a line break
 *   crushed   a "…" that leaves only a few letters
 *   overlap   two pieces of text are drawn over each other
 *   squeezed  text wraps every word or two for four lines or more (five for a headline)
 *   tiny      text under 9px
 *   tap       on phones, a control smaller than 24px with another one right next to it (WCAG 2.5.8)
 *
 * If something is deliberate, put data-responsive-ok="cut overlap" on the element, or list the
 * component in scripts/responsive-allow.json with the reason. The list may only shrink.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { registry } from "../registry/index";
import { recipes } from "../registry/recipes/index";
import { templates } from "../registry/templates";

const BASE = process.env.RESPONSIVE_URL ?? "http://localhost:3000";
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");
const SHOTS = join(__dirname, "../.visual/responsive");
const ALLOW = join(__dirname, "responsive-allow.json");
const SLOTS = [280, 320, 360, 420, 480, 560, 640, 720, 800, 900, 1024, 1200, 1440];
const PHONES = [320, 390];
const PAGES = [320, 390, 768, 1024, 1440];

const args = process.argv.slice(2);
const shots = args.includes("--shots");
const examples = [...templates, ...recipes].map((x) => `examples/${x.slug}`);
const named = [...args.filter((a) => !a.startsWith("--")), ...(process.env.COMPONENTS ?? "").split(",").map((n) => n.trim()).filter(Boolean)];
const only = named.flatMap((a) => (a === "examples" ? examples : [a]));
const all = [...registry.map((e) => e.name), ...examples];
const unknown = only.filter((n) => !all.includes(n));
if (unknown.length) throw new Error(`Unknown components: ${unknown.join(", ")}`);

type Finding = { rule: string; what: string };
type Failure = Finding & { name: string; pass: string };

/** Runs in the page. Looks at what is drawn inside the demo and returns what is wrong with it. */
function audit(touch: boolean): Finding[] {
  const root = document.querySelector<HTMLElement>("main [data-theme]") ?? document.querySelector<HTMLElement>("[data-theme]")!;
  const frame = root.getBoundingClientRect();
  const found = new Map<string, Finding>();
  const styles = new Map<Element, CSSStyleDeclaration>();
  const css = (el: Element) => styles.get(el) ?? styles.set(el, getComputedStyle(el)).get(el)!;

  const say = (rule: string, el: Element, detail: string) => {
    if (el.closest(`[data-responsive-ok~="${rule}"]`)) return;
    const text = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 32);
    const cls = (el.getAttribute("class") ?? "").split(/\s+/).slice(0, 5).join(".");
    const key = `${rule} ${el.tagName}${cls}`;
    if (!found.has(key)) found.set(key, { rule, what: `<${el.tagName.toLowerCase()} .${cls}> "${text}" ${detail}` });
  };

  const up = function* (el: Element) {
    for (let p: Element | null = el; p && p !== root; p = p.parentElement) yield p;
  };
  const shown = (el: Element) => {
    // Nearly see-through means on its way in or out. checkVisibility covers the closed half of a <details>, too.
    if (!el.checkVisibility()) return false;
    for (const p of up(el)) {
      const s = css(p);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) < 0.3) return false;
      if (p.getAttribute("aria-hidden") === "true" || p.hasAttribute("inert")) return false;
      // Screen-reader-only text.
      if (s.position === "absolute" && (s.clipPath === "inset(50%)" || s.clip === "rect(0px, 0px, 0px, 0px)")) return false;
    }
    return true;
  };
  /** Turned or in perspective: its box on screen says little about its layout. */
  const tilted = (el: Element) => {
    for (const p of up(el)) {
      const s = css(p);
      if (s.transformStyle === "preserve-3d" || s.perspective !== "none") return true;
      const t = s.rotate !== "none" ? "r" : s.transform;
      if (t === "r" || t.startsWith("matrix3d")) return true;
      const m = t.match(/^matrix\(([^)]+)/)?.[1].split(",").map(Number);
      if (m && Math.abs(m[1]) > 0.02) return true;
    }
    return false;
  };
  const clipsX = (s: CSSStyleDeclaration) => s.overflowX !== "visible";
  const scrolls = (v: string) => v === "auto" || v === "scroll";

  type Line = { el: Element; box: DOMRect };
  const lines: Line[] = [];

  for (const el of root.querySelectorAll<HTMLElement>("*")) {
    if (!shown(el)) continue;
    const s = css(el);
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const flat = !tilted(el);

    // spill
    if (flat && (box.right > frame.right + 1 || box.left < frame.left - 1) && s.position !== "fixed") {
      let held = false;
      for (const p of up(el)) if (p !== el && clipsX(css(p))) held = true;
      if (!held) say("spill", el, `sticks out ${Math.round(Math.max(box.right - frame.right, frame.left - box.left))}px`);
    }

    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent!.trim());
    if (!own.length || el instanceof SVGElement || ["STYLE", "SCRIPT", "OPTION"].includes(el.tagName)) continue;
    const range = document.createRange();
    const rects = own.flatMap((n) => (range.selectNodeContents(n), [...range.getClientRects()])).filter((r) => r.width > 1);
    if (!rects.length) continue;
    const text = own.map((n) => n.textContent!.trim()).join(" ");

    if (parseFloat(s.fontSize) < 9) say("tiny", el, `is ${parseFloat(s.fontSize).toFixed(1)}px`);
    if (!flat) continue;

    // cut and crushed: does an ancestor hide part of the text?
    let seen = rects.map((r) => new DOMRect(r.x, r.y, r.width, r.height));
    const trim = (b: DOMRect) => {
      seen = seen
        .map((r) => {
          const x = Math.max(r.x, b.x);
          const y = Math.max(r.y, b.y);
          return new DOMRect(x, y, Math.min(r.right, b.right) - x, Math.min(r.bottom, b.bottom) - y);
        })
        .filter((r) => r.width > 1 && r.height > 1);
    };
    let reachable = false;
    for (const p of up(el)) {
      if (!seen.length) break;
      const ps = css(p);
      if (ps.overflowX === "visible" && ps.overflowY === "visible") continue;
      const b = p.getBoundingClientRect();
      const over = Math.max(...seen.map((r) => Math.max(r.right - b.right, b.left - r.left)));
      const under = Math.max(...seen.map((r) => Math.max(r.bottom - b.bottom, b.top - r.top)));
      const canScroll = scrolls(ps.overflowX) || scrolls(ps.overflowY);
      if (ps.textOverflow === "ellipsis" && over > 1) {
        const perLetter = Math.max(...rects.map((r) => r.width)) / text.length;
        const letters = Math.floor(p.clientWidth / perLetter) - 1;
        if (letters < Math.min(6, text.length * 0.6)) say("crushed", el, `shows about ${Math.max(0, letters)} of ${text.length} letters`);
      } else if (canScroll || ps.webkitLineClamp !== "none") {
        // Can be scrolled to, or shortened on purpose with an ellipsis.
      } else if (clipsX(ps) && over > 2) say("cut", el, `is cut off ${Math.round(over)}px at the side`);
      else if (ps.overflowY !== "visible" && under > parseFloat(s.fontSize) * 0.4) say("cut", el, `is cut off ${Math.round(under)}px at the top or bottom`);
      reachable ||= canScroll;
      trim(b);
    }
    if (!seen.length) continue;

    // box
    if (!reachable && s.overflowX === "visible" && s.display !== "inline" && el.clientWidth && el.scrollWidth > el.clientWidth + 2) {
      const over = Math.max(...rects.map((r) => Math.max(r.right - box.right, box.left - r.left)));
      if (over > 2) say("box", el, `is ${Math.round(over)}px wider than its box`);
    }

    // box, the other way: a second line that a fixed height has no room for
    if (!reachable && s.overflowY === "visible" && s.display !== "inline" && new Set(rects.map((r) => Math.round(r.top / 4))).size > 1) {
      const over = Math.max(...rects.map((r) => Math.max(r.bottom - box.bottom, box.top - r.top)));
      if (over > parseFloat(s.fontSize) * 0.25) say("box", el, `is ${Math.round(over)}px taller than its box`);
    }

    // broken: an inline element with its own background that no longer fits on one line. box-decoration-clone says it is a highlight, made to wrap.
    if (s.display === "inline" && parseFloat(s.paddingLeft) > 2 && el.getClientRects().length > 1 && s.boxDecorationBreak !== "clone" && !/, 0\)$|^transparent$/.test(s.backgroundColor))
      say("broken", el, "is split across two lines");

    // squeezed
    const rows = new Set(rects.map((r) => Math.round(r.top / 4))).size;
    const headline = parseFloat(s.fontSize) >= 24;
    if (rows >= (headline ? 5 : 4) && text.length / rows < 9) say("squeezed", el, `wraps ${text.length} letters over ${rows} lines`);

    for (const r of seen) lines.push({ el, box: r });
  }

  // overlap
  lines.sort((a, b) => a.box.top - b.box.top);
  const under = (l: Line, x: number, y: number) => {
    // Hidden behind something solid, like a sticky header or an open menu? Then it isn't a clash.
    const top = document.elementFromPoint(x, y);
    return !top || top === l.el || l.el.contains(top) || top.contains(l.el);
  };
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i];
    for (let j = i + 1; j < lines.length && lines[j].box.top < a.box.bottom; j++) {
      const b = lines[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
      const h = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      if (w < 4 || h < 0.35 * Math.min(a.box.height, b.box.height)) continue;
      const x = Math.max(a.box.left, b.box.left) + w / 2;
      const y = Math.max(a.box.top, b.box.top) + h / 2;
      const inView = y > 0 && y < innerHeight && x > 0 && x < innerWidth;
      if (inView && !(under(a, x, y) && under(b, x, y)) && document.elementFromPoint(x, y) !== root) {
        const top = document.elementFromPoint(x, y)!;
        const solid = [...up(top)].some((p) => !p.contains(a.el) !== !p.contains(b.el) && (css(p).backgroundImage !== "none" || !/, 0\)$|^transparent$/.test(css(p).backgroundColor)));
        if (solid) continue;
      }
      if (b.el.closest(`[data-responsive-ok~="overlap"]`)) continue;
      say("overlap", a.el, `is drawn over "${(b.el.textContent ?? "").trim().slice(0, 24)}"`);
    }
  }

  // tap
  if (touch) {
    const targets = [...root.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [role=button], [role=tab], [role=switch], [role=slider]")]
      .filter((el) => shown(el) && !tilted(el) && !(el as HTMLButtonElement).disabled)
      .map((el) => {
        // A checkbox inside a label is as big as the label.
        const label = el.closest("label");
        return { el, box: (label ?? el).getBoundingClientRect() };
      })
      .filter((t) => t.box.width > 1 && t.box.height > 1);
    for (const t of targets) {
      if (t.box.width >= 23.5 && t.box.height >= 23.5) continue;
      if (css(t.el).display === "inline" && t.el.parentElement && t.el.parentElement.textContent!.trim().length > t.el.textContent!.trim().length + 8) continue;
      const cx = t.box.x + t.box.width / 2;
      const cy = t.box.y + t.box.height / 2;
      const near = targets.find((o) => {
        if (o === t || o.el.contains(t.el) || t.el.contains(o.el)) return false;
        const dx = Math.max(o.box.left - cx, 0, cx - o.box.right);
        const dy = Math.max(o.box.top - cy, 0, cy - o.box.bottom);
        return Math.hypot(dx, dy) < 12;
      });
      if (near) say("tap", t.el, `is ${Math.round(t.box.width)}×${Math.round(t.box.height)}px, right next to another control`);
    }
  }
  return [...found.values()];
}

/** Makes every sentence and label about 40% longer. */
function lengthen() {
  const walk = document.createTreeWalker(document.querySelector("[data-theme]")!, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const t = n.textContent!.trim();
    // Words only: numbers, units, initials and code don't grow in translation.
    if (!/\p{L}{3}/u.test(t) || /^[A-Z]{1,3}$/.test(t) || n.parentElement!.closest("style, script, svg, code, [aria-hidden=true]")) continue;
    const words = t.split(/\s+/);
    const extra = words.slice(0, Math.max(1, Math.round(words.length * 0.4))).join(" ");
    n.textContent = `${n.textContent} ${words.length === 1 ? extra.slice(0, Math.ceil(t.length * 0.4)) : extra}`;
  }
}

async function settle(page: Page) {
  // Two frames for ResizeObserver work, then jump CSS transitions to their end.
  await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    await frame();
    await frame();
    for (const a of document.getAnimations()) if (a instanceof CSSTransition) a.finish();
  });
}

/** Opens each closed menu, picker and panel, looks, and closes it again. */
async function openEach(page: Page, look: () => Promise<void>) {
  const closed = page.locator("[data-theme] [aria-expanded=false]:not(:disabled):visible, [data-theme] details:not([open]) > summary");
  // Six is enough: after that it is more rows of the same list.
  const handles = (await closed.elementHandles()).slice(0, 6);
  for (const h of handles) {
    const clicked = await h.evaluate((node) => {
      const el = node as HTMLElement;
      if (!el.isConnected) return false;
      el.scrollIntoView({ block: "center" });
      // Behind an open dialog, nobody can press it.
      const b = el.getBoundingClientRect();
      const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      if (!top || !(el.contains(top) || top.contains(el))) return false;
      el.click();
      return true;
    });
    if (!clicked) continue;
    await look();
    await page.keyboard.press("Escape");
    await h.evaluate((node) => {
      const el = node as HTMLElement;
      const open = el.getAttribute("aria-expanded") === "true" || (el.parentElement as HTMLDetailsElement).open === true;
      if (el.isConnected && open) el.click();
    });
  }
}

async function check(page: Page, name: string): Promise<Failure[]> {
  const out: Failure[] = [];
  const look = async (pass: string, touch = false) => {
    await settle(page);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    let found = await page.evaluate(audit, touch);
    let wider = touch ? await wide() : 0;
    // Canvas scenes place their labels a few frames after a resize, which takes seconds on a machine with no graphics card, so look again before believing it.
    for (const wait of [250, 1000, 3000]) {
      if (!found.length && wider <= 0) break;
      await page.waitForTimeout(wait);
      await settle(page);
      found = await page.evaluate(audit, touch);
      if (touch) wider = await wide();
    }
    if (wider > 0) out.push({ name, pass, rule: "spill", what: `the page scrolls ${wider}px sideways` });
    for (const f of found) out.push({ ...f, name, pass });
    if (shots) {
      const scope = page.locator(name.startsWith("examples/") ? "main [data-theme]" : "[data-theme]").first();
      await scope.screenshot({ path: join(SHOTS, name, `${pass.replace(" ", "-")}.png`) });
    }
  };
  const slot = (w: number | null) =>
    page.evaluate((w) => {
      const el = document.querySelector<HTMLElement>("[data-theme]")!;
      el.style.width = w ? `${w}px` : "";
    }, w);

  const phone = async (w: number, pass: string) => {
    await page.setViewportSize({ width: w, height: 800 });
    await look(pass, true);
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  const res = await page.goto(`${BASE}/${name.startsWith("examples/") ? "" : "embed/"}${name}`, { waitUntil: "load" });
  if (!res?.ok()) throw new Error(`${name}: HTTP ${res?.status()}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  if (name.startsWith("examples/")) {
    for (const w of PAGES) await (w < 500 ? phone(w, `phone ${w}`) : page.setViewportSize({ width: w, height: 900 }).then(() => look(`window ${w}`)));
    return out;
  }
  for (const w of SLOTS) {
    await slot(w);
    await look(`slot ${w}`);
  }
  await slot(null);
  for (const w of PHONES) {
    await phone(w, `phone ${w}`);
    if (w === 320) await openEach(page, () => phone(w, "open 320"));
  }
  await page.evaluate(() => (document.documentElement.style.fontSize = "150%"));
  await look("text 390");
  await page.evaluate(() => (document.documentElement.style.fontSize = ""));
  await page.evaluate(lengthen);
  // A nudge, so scenes that measure their labels do it again.
  await page.setViewportSize({ width: 389, height: 800 });
  await settle(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await look("long 390");
  await page.setViewportSize({ width: 1440, height: 900 });
  await slot(720);
  await look("long 720");
  return out;
}

async function main() {
  const allow: Record<string, Record<string, string>> = existsSync(ALLOW) ? JSON.parse(readFileSync(ALLOW, "utf8")) : {};
  const names = only.length ? only : all;
  if (shots) for (const n of names) mkdirSync(join(SHOTS, n), { recursive: true });
  const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : undefined);
  const queue = [...names];
  const failures: Failure[] = [];
  const allowed = new Set<string>();

  await Promise.all(
    Array.from({ length: Number(process.env.RESPONSIVE_CONCURRENCY ?? 4) }, async () => {
      const context = await browser.newContext({ reducedMotion: process.env.RESPONSIVE_MOTION ? "no-preference" : "reduce" });
      // tsx keeps function names with a __name() helper that doesn't exist in the page.
      await context.addInitScript("window.__name = (f) => f");
      const page = await context.newPage();
      await page.clock.setFixedTime(FIXED_TIME);
      for (let name = queue.shift(); name; name = queue.shift()) {
        for (const f of await check(page, name)) {
          if (allow[name]?.[f.rule]) allowed.add(`${name} ${f.rule}`);
          else failures.push(f);
        }
      }
      await context.close();
    }),
  );
  await browser.close();

  const groups = new Map<string, Failure[]>();
  for (const f of failures) {
    const key = `${f.name}: ${f.rule}  ${f.what.replace(/\d+px|\d+ (of|letters)|over \d+/g, "…")}`;
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  let last = "";
  for (const name of names)
    for (const list of [...groups.values()].filter((g) => g[0].name === name)) {
      if (last !== name) console.log(`\n✗ ${(last = name)}`);
      console.log(`    ${list[0].rule.padEnd(9)} ${list[0].what}\n              at ${list.map((f) => f.pass).join(", ")}`);
      if (process.env.GITHUB_ACTIONS) console.log(`::error title=Responsive::${name}: ${list[0].what} (${list[0].pass})`);
    }
  // An allowance nobody needs any more has to go.
  const stale = only.length ? [] : Object.entries(allow).flatMap(([n, rules]) => Object.keys(rules).filter((r) => !allowed.has(`${n} ${r}`)).map((r) => `${n} ${r}`));
  for (const s of stale) console.log(`\n✗ ${s} is fixed: remove it from scripts/responsive-allow.json`);

  const bad = new Set(failures.map((f) => f.name)).size;
  console.log(`\n${names.length} components and pages checked: ${bad ? `${bad} with problems (${groups.size} in all)` : "no problems"}.`);
  process.exit(bad || stale.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
