/**
 * Films the gallery's moving previews: public/clips/<theme>/<component>.webm, a few silent seconds
 * of each component in use, one per featured theme. Cards show the still from `npm run thumbs` first.
 *
 *   npm run build && npm start &     # or point CLIPS_URL at a running build
 *   npm run clips                    # components that have no clip yet
 *   npm run clips -- dock button     # film these again
 *   npm run clips -- --all           # film everything again
 *
 * What happens in a clip follows the component's tags: "scroll" scrolls its demo, "drag" drags across
 * it, "cursor" and "hover" glide a pointer over it. registry/previews/<component>.json overrides that;
 * see Preview below and CONTRIBUTING.md. Needs ffmpeg. The clips are committed, like the thumbnails.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type CDPSession, type Page } from "playwright";
import { allComponents, registry, type RegistryEntry } from "../registry/index";
import { featuredThemes } from "../lib/themes";
import { FIXED_TIME, frame, hideStateSwitch } from "./frame-demo";

/** A Playwright selector, so CSS or `text=` (its centre), or a point as fractions of the frame. */
type Target = string | [x: number, y: number];
type Step = { at: number; for?: number } & (
  | { move: Target }
  | { click: Target }
  | { drag: [Target, Target] }
  | { type: string }
  | { press: string }
  | { scroll: [from: number, to: number] }
);
/** `still` is for components with nothing to show in motion: their card keeps the still image. */
type Preview = { seconds?: number; start?: number; steps?: Step[]; still?: boolean };

const BASE = process.env.CLIPS_URL ?? "http://localhost:3000";
const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "public/clips");
const FPS = 24;
const WIDTH = 640;
const HEIGHT = 480;
/** The end fades into the start over this many frames, so the loop has no jump. */
const FADE = 8;

const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith("--"));
const unknown = names.filter((n) => !registry.some((e) => e.name === n));
if (unknown.length) throw new Error(`Unknown components: ${unknown.join(", ")}`);
const themes = process.env.CLIPS_THEMES?.split(",") ?? featuredThemes.map((t) => t.slug);
const file = (theme: string, name: string) => join(OUT, theme, `${name}.webm`);

function ownPreview(name: string): Preview {
  const path = join(ROOT, "registry/previews", `${name}.json`);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}

function previewFor(entry: RegistryEntry) {
  const own = ownPreview(entry.name);
  const seconds = own.seconds ?? 4;
  const has = (tag: string) => entry.tags?.includes(tag);
  const glide: Step[] = [
    { at: 0.2, move: [0.72, 0.4], for: 0.9 },
    { at: 1.3, move: [0.35, 0.6], for: 1.1 },
    { at: 2.6, move: [0.55, 0.45], for: 0.8 },
  ];
  const steps: Step[] = has("scroll")
    ? [{ at: 0, scroll: [0, 1], for: seconds }]
    : has("drag")
      ? [{ at: 0.5, drag: [[0.65, 0.5], [0.35, 0.5]], for: 1.1 }, { at: 2.2, drag: [[0.4, 0.5], [0.62, 0.5]], for: 1 }]
      : has("cursor") || has("hover")
        ? glide
        : [];
  return { seconds, start: own.start ?? 0.4, steps: own.steps ?? steps };
}

/** Moves the page's clock on. CSS and Web Animations ignore the fake clock, so move them by hand. */
async function advance(page: Page, ms: number) {
  await page.clock.fastForward(ms);
  await page.evaluate((ms) => {
    const w = window as unknown as { heldAnimations?: WeakSet<Animation> };
    const held = (w.heldAnimations ??= new WeakSet());
    for (const a of document.getAnimations()) {
      if (a.playState === "running" || a.pending) {
        const fresh = !held.has(a);
        a.pause();
        held.add(a);
        if (fresh && !(a.timeline && "source" in a.timeline)) a.currentTime = 0;
      } else if (a.playState !== "paused" || !held.has(a)) continue;
      if (a.timeline !== document.timeline || !a.effect) continue;
      const next = Number(a.currentTime ?? 0) + ms * a.playbackRate;
      const end = Number(a.effect.getComputedTiming().endTime);
      if (next >= end || next < 0) a.finish();
      else a.currentTime = next;
    }
  }, ms);
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Carries out the preview's steps, one frame at a time. */
class Director {
  private at: [number, number] = [0.5, 1.1];
  private from = this.at;
  private begun = new Set<Step>();
  private ended = new Set<Step>();
  private held = new Set<Step>();
  private typed = new Map<Step, number>();
  private targets = new Map<Step, [number, number][]>();
  constructor(
    private page: Page,
    private steps: Step[],
  ) {}

  private async point(target: Target): Promise<[number, number]> {
    if (typeof target !== "string") return target;
    const box = await this.page.locator(target).first().boundingBox({ timeout: 2_000 });
    if (!box) throw new Error(`Nothing to point at: ${target}`);
    const { width, height } = this.page.viewportSize()!;
    return [(box.x + box.width / 2) / width, (box.y + box.height / 2) / height];
  }

  private async pointer(to: [number, number]) {
    this.at = to;
    const { width, height } = this.page.viewportSize()!;
    const [x, y] = [to[0] * width, to[1] * height];
    await this.page.mouse.move(x, y);
    await this.page.evaluate(([x, y]) => {
      const el = document.getElementById("clip-pointer");
      if (el) el.style.translate = `${x}px ${y}px`;
    }, [x, y]);
  }

  /** `t` is seconds into the clip. */
  async run(t: number) {
    const mix = (a: [number, number], b: [number, number], k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (const step of this.steps) {
      // The pointer needs time to get to what it clicks or drags.
      const lead = "click" in step || "drag" in step ? 0.45 : 0;
      if (t < step.at - lead || this.ended.has(step)) continue;
      if (!this.begun.has(step)) {
        this.begun.add(step);
        this.from = this.at;
        const goals = "move" in step ? [step.move] : "click" in step ? [step.click] : "drag" in step ? step.drag : [];
        this.targets.set(step, await Promise.all(goals.map((g) => this.point(g))));
      }
      const [first, second] = this.targets.get(step)!;
      const length = step.for ?? ("type" in step ? step.type.length * 0.07 : 0.6);
      const k = Math.min(1, Math.max(0, (t - step.at) / length));
      if ("move" in step) await this.pointer(mix(this.from, first, ease(k)));
      else if ("click" in step) {
        if (t < step.at) {
          await this.pointer(mix(this.from, first, ease((t - step.at + lead) / lead)));
          continue;
        }
        await this.pointer(first);
        if (!this.held.has(step)) await this.page.mouse.down();
        this.held.add(step);
        if (step.for && k < 1) continue; // press and hold
        await this.page.mouse.up();
        this.ended.add(step);
        continue;
      } else if ("drag" in step) {
        if (t < step.at) await this.pointer(mix(this.from, first, ease((t - step.at + lead) / lead)));
        else {
          if (!this.held.has(step)) {
            this.held.add(step);
            await this.pointer(first);
            await this.page.mouse.down();
          }
          await this.pointer(mix(first, second, ease(k)));
          if (k === 1) await this.page.mouse.up();
        }
      } else if ("type" in step) {
        const done = Math.round(k * step.type.length);
        const typed = this.typed.get(step) ?? 0;
        if (done > typed) await this.page.keyboard.type(step.type.slice(typed, done));
        this.typed.set(step, done);
      } else if ("press" in step) {
        await this.page.keyboard.press(step.press);
        this.ended.add(step);
      } else if ("scroll" in step) {
        await this.page.evaluate((p) => {
          const page = document.scrollingElement!;
          const inner = document.querySelector("[data-thumb-scroll]") ?? [...document.querySelectorAll("body *")].find((el) => el.scrollHeight > el.clientHeight + 40 && ["auto", "scroll"].includes(getComputedStyle(el).overflowY));
          const el = inner ?? page;
          // Reacts to the page scrolling past, so give the page somewhere to scroll.
          if (el === page && page.scrollHeight <= page.clientHeight + 40) document.querySelector<HTMLElement>("[data-theme]")!.style.paddingBlock = "60vh";
          el.scrollTop = (el.scrollHeight - el.clientHeight) * p;
        }, step.scroll[0] + (step.scroll[1] - step.scroll[0]) * ease(k));
      }
      if (k === 1) this.ended.add(step);
    }
  }
}

/** Busy scenes, like thousands of particles, are squeezed harder to stay under this many bytes. */
const HEAVY = 250_000;

async function encode(dir: string, frames: number, out: string) {
  await compress(dir, frames, out, 40);
  if (statSync(out).size > HEAVY) await compress(dir, frames, out, 50);
}

function compress(dir: string, frames: number, out: string, crf: number) {
  // The frames after the end fade into the first ones, and the last frame leads straight into that fade.
  const loop = [
    `[0]split=3[a][b][c]`,
    `[a]trim=start_frame=0:end_frame=${FADE},setpts=PTS-STARTPTS[head]`,
    `[b]trim=start_frame=${FADE}:end_frame=${frames},setpts=PTS-STARTPTS[body]`,
    `[c]trim=start_frame=${frames}:end_frame=${frames + FADE},setpts=PTS-STARTPTS[tail]`,
    `[tail][head]blend=all_expr='A+(B-A)*(N+1)/${FADE + 1}'[seam]`,
    `[seam][body]concat=n=2,format=yuv420p[v]`,
  ].join(";");
  const ffmpeg = spawn("ffmpeg", [
    ..."-y -loglevel error -framerate".split(" "), `${FPS}`, "-i", join(dir, "%03d.jpg"),
    "-filter_complex", loop, "-map", "[v]",
    ..."-c:v libvpx-vp9 -b:v 0 -deadline good -cpu-used 2 -row-mt 0 -threads 1 -g 240 -an".split(" "), "-crf", `${crf}`, out,
  ]);
  let error = "";
  ffmpeg.stderr.on("data", (d) => (error += d));
  return new Promise<void>((done, fail) => ffmpeg.on("close", (code) => (code ? fail(new Error(error)) : done())));
}

async function film(page: Page, cdp: CDPSession, entry: RegistryEntry, theme: string) {
  const { seconds, start, steps } = previewFor(entry);
  const url = `${BASE}/embed/${entry.name}?theme=${theme}`;
  const open = async () => {
    const res = await page.goto(url, { waitUntil: "load" });
    if (!res?.ok()) throw new Error(`HTTP ${res?.status()}`);
    await page.locator(`[data-theme="${theme}"] *`).first().waitFor({ state: "attached" });
    await page.evaluate(() => document.fonts.ready);
  };

  // Frame it as its still image is framed, then start over with motion on.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open();
  await page.clock.runFor(1_000);
  await hideStateSwitch(page);
  await frame(page, entry);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open();
  // Demos load in their own chunk. Wait for it in real time, with the page's clock barely moving.
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(30);
    await advance(page, 5);
  }
  await hideStateSwitch(page);
  if (!steps.some((s) => "scroll" in s)) await frame(page, entry);
  await page.evaluate(() => {
    document.head.insertAdjacentHTML("beforeend", "<style>*{scrollbar-width:none!important;caret-color:transparent}</style>");
    // Clips are filmed without a real pointer on screen, so draw one.
    document.body.insertAdjacentHTML(
      "beforeend",
      `<svg id="clip-pointer" aria-hidden="true" viewBox="0 0 24 24" style="position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;translate:-99px -99px;filter:drop-shadow(0 1px 2px #0006)"><path d="M5 3l14 8-6.2 1.6L9.6 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    );
    const size = innerWidth / 22;
    Object.assign(document.getElementById("clip-pointer")!.style, { width: `${size}px`, height: `${size}px`, marginLeft: `${-size / 5}px`, marginTop: `${-size / 8}px` });
  });

  const director = new Director(page, steps);
  const tick = 1000 / FPS;
  for (let t = 0; t < start * 1000; t += tick) await advance(page, tick);
  const dir = mkdtempSync(join(tmpdir(), "clip-"));
  const { width, height } = page.viewportSize()!;
  const frames = Math.round(seconds * FPS);
  try {
    for (let i = 0; i < frames + FADE; i++) {
      await director.run(i / FPS);
      // Two half steps: scenes lower their resolution when frames arrive late.
      await advance(page, tick / 2);
      await advance(page, tick / 2);
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 90,
        clip: { x: 0, y: await page.evaluate(() => window.scrollY), width, height, scale: WIDTH / width },
      });
      writeFileSync(join(dir, `${String(i).padStart(3, "0")}.jpg`), Buffer.from(shot.data, "base64"));
    }
    await encode(dir, frames, file(theme, entry.name));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

async function main() {
  for (const t of themes) mkdirSync(join(OUT, t), { recursive: true });
  const jobs = themes.flatMap((theme) =>
    registry
      .filter((e) => !ownPreview(e.name).still)
      .filter((e) => (names.length ? names.includes(e.name) : args.includes("--all") || !existsSync(file(theme, e.name))))
      .map((entry) => ({ theme, entry })),
  );
  const total = jobs.length;
  const failed: string[] = [];
  const worker = async () => {
    // A browser each: pages in one browser would queue for the same graphics process.
    const browser = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : undefined);
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const label = `${job.theme}/${job.entry.name}`;
      const began = Date.now();
      // A context each: a page that ends badly can't spoil the next one.
      const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(20_000);
        // Draw canvases at about the size they are filmed at. Without a graphics card that halves the wait.
        await page.addInitScript((width) => {
          Object.defineProperty(window, "devicePixelRatio", { get: () => Math.min(2, Math.max(0.6, (1.1 * width) / innerWidth)) });
        }, WIDTH);
        await page.clock.install({ time: FIXED_TIME });
        await page.clock.pauseAt(new Date(FIXED_TIME.getTime() + 1_000));
        await film(page, await context.newCDPSession(page), job.entry, job.theme);
        console.log(`${label} ${((Date.now() - began) / 1000).toFixed(0)}s`);
      } catch (e) {
        failed.push(label);
        console.error(`${label}: ${e instanceof Error ? e.message : e}`);
      }
      await context.close();
    }
    await browser.close();
  };
  await Promise.all(Array.from({ length: Number(process.env.CLIPS_CONCURRENCY ?? 4) }, worker));

  // Drop clips of components and themes that no longer exist. Ones that are only turned off keep theirs.
  for (const theme of readdirSync(OUT)) {
    if (!featuredThemes.some((t) => t.slug === theme)) rmSync(join(OUT, theme), { recursive: true });
    else for (const f of readdirSync(join(OUT, theme))) if (!allComponents.some((e) => `${e.name}.webm` === f && !ownPreview(e.name).still)) rmSync(join(OUT, theme, f));
  }
  console.log(`clips: ${total - failed.length} filmed → public/clips`);
  if (failed.length) throw new Error(`Not filmed: ${failed.join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
