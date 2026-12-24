"use client";
/**
 * WordForks: a sentence as a river of choices. Every word the model could have written is there, as wide as it was likely. Pick another and the text reroutes.
 *
 * Use when: people should steer generated text word by word, or see how sure a model was.
 *
 * Usage:
 * ```tsx
 * <WordForks
 *   start="Your order"
 *   forks={[
 *     { text: "ships", chance: 0.7, then: [{ text: "today", chance: 0.8 }, { text: "tomorrow", chance: 0.2 }] },
 *     { text: "is delayed", chance: 0.3, then: [{ text: "by a day", chance: 1 }] },
 *   ]}
 *   onChange={(text) => setDraft(text)}
 * />
 * ```
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, seeded, type SceneSetup } from "@/lib/scene";

export type WordFork = {
  /** One word, or a few that always come together. */
  text: string;
  /** How likely the model found it, from 0 to 1. */
  chance: number;
  /** What could come next. Leave out at the end of the sentence. */
  then?: WordFork[];
};

export type WordForksProps = {
  /** The words before the first choice. */
  start: string;
  forks: WordFork[];
  /** Show the slider that makes unlikely words likelier. */
  temperature?: boolean;
  /** Seconds between words while it writes. */
  pace?: number;
  /** Called with the whole sentence whenever it is finished or rerouted. */
  onChange?: (text: string) => void;
  className?: string;
};

/** Chances after turning the heat up or down. 1 leaves them alone. */
function heated(options: WordFork[], heat: number) {
  const raw = options.map((o) => Math.pow(Math.max(o.chance, 0.001), 1 / heat));
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((r) => r / sum);
}

type Spot = { key: string; text: string; step: number; option: number; chosen: boolean; /** Lanes above (-) or below (+) the river. */ lane: number; chance: number };

/** The words on the current path, each with the ones it was picked over. */
function lay(start: string, forks: WordFork[], picks: number[], heat: number) {
  const spots: Spot[] = [{ key: "start", text: start, step: 0, option: 0, chosen: true, lane: 0, chance: 1 }];
  let options: WordFork[] | undefined = forks;
  let trail = "";
  for (let step = 1; options?.length; step++) {
    const chances = heated(options, heat);
    const best = chances.indexOf(Math.max(...chances));
    const pick = Math.min(picks[step - 1] ?? best, options.length - 1);
    let above = 0, below = 0;
    options.forEach((o, option) => {
      const chosen = option === pick;
      const lane: number = chosen ? 0 : (above + below + step) % 2 ? ++below : -++above;
      spots.push({ key: `${trail}/${option}`, text: o.text, step, option, chosen, lane, chance: chances[option] });
    });
    trail += `/${pick}`;
    options = options[pick].then;
  }
  return spots;
}

type Place = { x: number; y: number; show: number; wide: number; tall: number };

function createRiver(pace: number, tell: (written: number) => void) {
  let spots: Spot[] = [];
  let written = Infinity;
  let clock = 0;
  let focus: number | null = null;
  let redraw = () => {};
  const places = new Map<string, Place>();

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    let camera = 0;
    let settled = false;
    let turned = 0;
    return {
      draw(f) {
        begin2d(ctx, f);
        const { width: w, height: h, colors } = f;
        const last = Math.max(...spots.map((s) => s.step));
        if (f.still) written = last;
        else {
          clock += f.dt;
          if (written < last && clock > pace) {
            clock = 0;
            tell(++written);
          }
        }
        const head = Math.min(written, last);
        const ease = (from: number, to: number, speed: number) => (f.still || !settled ? to : damp(from, to, speed, f.dt));

        // Measure the words, then give every step the room its chosen word needs.
        const els = new Map([...root.querySelectorAll<HTMLElement>("[data-spot]")].map((el) => [el.dataset.spot!, el]));
        const size = (s: Spot) => {
          const el = els.get(s.key);
          return [el?.offsetWidth ?? 0, el?.offsetHeight ?? 0];
        };
        const starts: number[] = [];
        let x = 0;
        // Close the gaps a little when that lets the whole sentence fit.
        const words = spots.reduce((sum, s) => sum + (s.chosen ? size(s)[0] : 0), 0);
        const spare = (w - 110 - words) / Math.max(1, last);
        const gap = spare >= 46 ? Math.min(74, spare) : 74;
        for (let step = 0; step <= last; step++) {
          starts[step] = x;
          const chosen = spots.find((s) => s.step === step && s.chosen)!;
          x += size(chosen)[0] + gap;
        }
        const bend = (step: number) => Math.sin(step * 1.15) * Math.min(22, h * 0.05);
        const laneGap = Math.min(66, h / 5.4);

        const alive = new Set<string>();
        for (const s of spots) {
          alive.add(s.key);
          const [wide, tall] = size(s);
          const seen = s.step <= head + (f.still ? 0 : 1);
          const goal = { x: starts[s.step], y: bend(s.step) + s.lane * laneGap + (s.lane ? Math.sin(s.step * 2 + s.option) * 6 : 0) };
          let p = places.get(s.key);
          if (!p) places.set(s.key, (p = { x: goal.x - 40, y: bend(s.step - 1), show: 0, wide, tall }));
          p.x = ease(p.x, goal.x, 7);
          p.y = ease(p.y, goal.y, 7);
          p.show = ease(p.show, seen ? 1 : 0, s.step > head ? 3.5 : 8);
          Object.assign(p, { wide, tall });
        }
        for (const key of places.keys()) if (!alive.has(key)) places.delete(key);

        // The camera keeps the newest word a little right of the middle. Dragging looks around.
        const on = focus ?? head;
        const word = spots.find((s) => s.step === on && s.chosen);
        const total = starts[last] + Math.max(0, ...spots.filter((s) => s.step === last).map((s) => size(s)[0] + (s.chosen ? 0 : 36)));
        const middle = starts[on] + (word ? size(word)[0] / 2 : 0);
        let goal = middle - w * (focus === null ? 0.5 : 0.45);
        goal = total < w - 48 ? (total - w) / 2 : clamp(goal, -28, total - w + 40);
        camera = ease(camera, goal, 3.2);
        turned = f.yaw * -340;
        const room = Math.max(0, total - w + 68);
        const look = clamp(camera + turned, -28 - (total < w ? w : 0), Math.max(room, camera));
        const middleY = h / 2;
        const at = (p: Place): [number, number] => [p.x - look, middleY + p.y];

        const flow = (x0: number, y0: number, a: number, x1: number, y1: number, b: number) => {
          const m = (x0 + x1) / 2;
          ctx.beginPath();
          ctx.moveTo(x0, y0 - a / 2);
          ctx.bezierCurveTo(m, y0 - a / 2, m, y1 - b / 2, x1, y1 - b / 2);
          ctx.lineTo(x1, y1 + b / 2);
          ctx.bezierCurveTo(m, y1 + b / 2, m, y0 + a / 2, x0, y0 + a / 2);
          ctx.closePath();
        };
        const FULL = 40;
        for (const s of [...spots].sort((a, b) => Number(a.chosen) - Number(b.chosen))) {
          const p = places.get(s.key)!;
          const [px, py] = at(p);
          // The settled words are drawn as one river, below.
          if (s.chosen && s.step <= head) continue;
          const before = places.get(spots.find((b) => b.step === s.step - 1 && b.chosen)!.key)!;
          const [bx, by] = at(before);
          const x0 = bx + before.wide;
          if (px < -260 || x0 > w + 60) continue;
          // Before a word is settled its options shimmer against each other.
          const open = s.step > head;
          const flicker = open ? 0.75 + 0.45 * Math.sin(f.time * 7 + s.option * 2.4) : 1;
          const thick = 3 + s.chance * 34 * flicker;
          const reach = lerp(x0, px, p.show);
          flow(x0, by, thick * 1.15, reach, lerp(by, py, p.show), thick);
          {
            const fade = ctx.createLinearGradient(x0, 0, px, 0);
            fade.addColorStop(0, alpha(open ? colors.accent : colors.foreground, open ? 0.3 : 0.05));
            fade.addColorStop(1, alpha(colors.foreground, (open ? 0.2 : 0.13) * p.show));
            ctx.fillStyle = fade;
          }
          ctx.fill();
          {
            // Roads not taken run on a little and thin out.
            const tail = ctx.createLinearGradient(px, 0, px + p.wide + 80, 0);
            tail.addColorStop(0, alpha(colors.foreground, 0.13 * p.show));
            tail.addColorStop(p.wide / (p.wide + 80), alpha(colors.foreground, 0.09 * p.show));
            tail.addColorStop(1, alpha(colors.foreground, 0));
            flow(px, py, thick, px + p.wide + 80, py + Math.sign(s.lane) * 12, thick * 0.3);
            ctx.fillStyle = tail;
            ctx.fill();
          }
        }

        const course = spots.filter((s) => s.chosen && s.step <= head).map((s) => places.get(s.key)!);
        const end = course[course.length - 1];
        const full = end.x + end.wide;
        // It pours into the newest word rather than appearing there.
        const length = course.length > 1 ? lerp(course[course.length - 2].x + course[course.length - 2].wide, full, end.show) : full;
        const height = (d: number) => {
          for (let i = 0; i < course.length; i++) {
            const p = course[i], next = course[i + 1];
            if (d <= p.x + p.wide || !next) return p.y;
            if (d < next.x) {
              const t = (d - p.x - p.wide) / Math.max(1, next.x - p.x - p.wide);
              return lerp(p.y, next.y, t * t * (3 - 2 * t));
            }
          }
          return end.y;
        };
        const from = Math.max(-40, look - 20), to = Math.min(length, look + w + 20);
        if (to > from) {
          const bank = (side: number, start: number, stop: number) => {
            const steps = Math.ceil(Math.abs(stop - start) / 5);
            for (let i = 0; i <= steps; i++) {
              const d = lerp(start, stop, i / steps);
              // Slow swells along the banks, and a rounded front.
              const swell = f.still ? 0 : Math.sin(d * 0.021 - f.time * 1.6 + side) * 1.6;
              const nose = Math.sqrt(clamp((length - d) / 14));
              ctx.lineTo(d - look, middleY + height(d) + side * (FULL / 2 + swell) * nose);
            }
          };
          const tint = ctx.createLinearGradient(-40 - look, 0, length - look, 0);
          tint.addColorStop(0, alpha(colors.accent, 0));
          tint.addColorStop(Math.min(0.9, 60 / (length + 40)), alpha(colors.accent, 0.2));
          tint.addColorStop(1, alpha(colors.accent, 0.42));
          ctx.fillStyle = tint;
          ctx.beginPath();
          bank(-1, from, to);
          bank(1, to, from);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = tint;
          ctx.lineWidth = 1.5;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            bank(side, from, to);
            ctx.stroke();
          }
        }

        // Light running down the river.
        const random = seeded(3);
        for (let i = 0; i < 90; i++) {
          const speed = 60 + random() * 110, seat = random(), lane = random() - 0.5, big = random();
          const d = (seat * 2400 + f.time * speed) % Math.max(600, length + 60);
          const px = d - look;
          if (d > length || px < -20 || px > w + 20) continue;
          const y = middleY + height(d) + lane * (FULL - 8);
          ctx.fillStyle = alpha(colors.accent, (0.25 + big * 0.55) * clamp((length - d) / 40));
          ctx.beginPath();
          ctx.roundRect(px - speed * 0.09, y - 0.9, speed * 0.09 + big * 3, 1.8, 1);
          ctx.fill();
        }

        for (const s of spots) {
          const el = els.get(s.key);
          if (!el) continue;
          const p = places.get(s.key)!;
          const [px, py] = at(p);
          el.style.transform = `translate(${px.toFixed(1)}px, ${(py - p.tall / 2).toFixed(1)}px)`;
          const visible = s.step <= head + 1;
          // The chosen word stays quiet until its turn comes.
          el.style.opacity = visible ? String(clamp((p.show - 0.7) * 4)) : "0";
          el.inert = !visible || p.show <= 0.7;
          el.style.visibility = el.inert ? "hidden" : "visible";
        }
        settled = els.size > 0;
      },
    };
  };
  return {
    setup,
    set(next: Spot[]) {
      spots = next;
      redraw();
    },
    /** Goes on writing from this step. */
    write(from: number) {
      written = from;
      clock = 0;
      focus = null;
      redraw();
    },
    look(step: number | null) {
      focus = step;
      redraw();
    },
  };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function WordForks({ start, forks, temperature = true, pace = 0.75, onChange, className }: WordForksProps) {
  const [picks, setPicks] = React.useState<number[]>([]);
  const [heat, setHeat] = React.useState(1);
  const [written, setWritten] = React.useState(0);
  const run = React.useRef(1);
  const river = React.useMemo(() => createRiver(pace, setWritten), [pace]);
  const spots = React.useMemo(() => lay(start, forks, picks, heat), [start, forks, picks, heat]);
  const path = spots.filter((s) => s.chosen);
  const text = path.map((s) => s.text).join(" ");

  React.useLayoutEffect(() => river.set(spots), [river, spots]);
  React.useEffect(() => river.write(0), [river]);
  const latest = React.useRef(onChange);
  React.useEffect(() => {
    latest.current = onChange;
  });
  React.useEffect(() => latest.current?.(text), [text]);

  const choose = (spot: Spot) => {
    if (spot.chosen) return river.look(spot.step);
    setPicks([...path.slice(1, spot.step).map((s) => s.option), spot.option]);
    setWritten(spot.step);
    river.write(spot.step);
  };
  /** Rolls the dice for each word, by its chance at the current heat. */
  const rewrite = () => {
    const random = seeded(run.current++ * 97);
    const next: number[] = [];
    for (let options: WordFork[] | undefined = forks; options?.length; ) {
      let roll = random();
      const chances = heated(options, heat);
      const pick = Math.max(0, chances.findIndex((c) => (roll -= c) <= 0));
      next.push(pick);
      options = options[pick].then;
    }
    setPicks(next);
    setWritten(0);
    river.write(0);
  };

  return (
    <section aria-label="Sentence with its alternatives" className={cn("@container w-full max-w-4xl text-foreground", className)}>
      {/* The river runs past both edges on purpose, and the whole sentence is written out below. */}
      <div data-responsive-ok="cut">
        <Scene
          setup={river.setup}
          drag
          label="The words the model chose between. Drag or use the arrow keys to look along the sentence."
          className="h-88 w-full overflow-clip [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)] @2xl:h-96"
        >
          {spots.map((s) => (
            <button
              key={s.key}
              type="button"
              data-spot={s.key}
              aria-pressed={s.chosen}
              onClick={() => choose(s)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && river.look(s.step)}
              onBlur={() => river.look(null)}
              className={cn(
                "absolute top-0 left-0 inline-flex h-11 cursor-pointer items-center gap-2 rounded-control px-2 whitespace-nowrap transition-[font-size,color] duration-300 motion-reduce:transition-none",
                ring,
                s.chosen ? "text-xl font-semibold tracking-tight @2xl:text-2xl" : "text-sm font-medium hover:text-foreground hover:underline hover:decoration-accent hover:decoration-2 hover:underline-offset-4 @2xl:text-base",
              )}
            >
              {s.text}
              {!s.chosen && <span className="text-xs font-normal tabular-nums">{Math.max(1, Math.round(s.chance * 100))}%</span>}
            </button>
          ))}
        </Scene>

        <p className="mx-auto mt-2 min-h-14 max-w-2xl px-2 text-center text-lg leading-relaxed text-balance">
          <span className="sr-only" aria-live="polite">{written >= path.length - 1 ? text : ""}</span>
          <span aria-hidden>
            {path.map((s) => (
              <span key={s.key} className={cn("transition-opacity duration-300 motion-reduce:opacity-100 motion-reduce:transition-none", s.step > written && "opacity-0")}>
                {s.step > 0 && " "}
                <span className={cn(s.step > 0 && s.chance < 0.5 && "underline decoration-accent decoration-2 underline-offset-4")}>{s.text}</span>
              </span>
            ))}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-2">
          <button
            type="button"
            onClick={rewrite}
            className={cn("inline-flex h-10 cursor-pointer items-center gap-2 rounded-control bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity motion-reduce:transition-none hover:opacity-90", ring)}
          >
            <RotateCcw aria-hidden className="size-4" />
            Write it again
          </button>
          {temperature && (
            <label className="flex items-center gap-3 text-sm text-muted">
              Safe
              <input
                type="range"
                min={0.4}
                max={3}
                step={0.1}
                value={heat}
                onChange={(e) => setHeat(Number(e.target.value))}
                aria-label="How surprising the words may be"
                className={cn("h-6 w-32 cursor-pointer rounded-control accent-accent", ring)}
              />
              Surprising
            </label>
          )}
        </div>
      </div>
    </section>
  );
}
