"use client";
/**
 * ThoughtTree: an AI's reasoning as a living tree. Ideas branch out, dead ends drop their leaves, and the answer flowers. A slider rewinds it.
 *
 * Use when: people should be able to see, and rewind, how an assistant or agent reached an answer.
 *
 * Usage:
 * ```tsx
 * <ThoughtTree
 *   question="Why did sign-ups drop?"
 *   thoughts={[
 *     { id: "ads", text: "Fewer ad clicks?" },
 *     { id: "spend", from: "ads", text: "Spend is flat", dropped: "Clicks match last week." },
 *     { id: "form", text: "Something in the form?" },
 *     { id: "bug", from: "form", text: "Phone field rejects +44 numbers", answer: true },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Flower2, Leaf, RotateCcw, Sprout } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneSetup } from "@/lib/scene";

export type Thought = {
  id: string;
  /** The thought it grew out of. Leave out for a first idea. */
  from?: string;
  text: string;
  /** Why this line was given up. Its branch withers. */
  dropped?: string;
  /** The thought that settled it. Its branch flowers. */
  answer?: boolean;
};

export type ThoughtTreeProps = {
  question: string;
  /** In the order they came up. */
  thoughts: Thought[];
  /** Seconds the whole tree takes to grow. */
  duration?: number;
  className?: string;
};

type Point = [number, number];
type Leaflet = { along: number; side: number; reach: number; size: number; angle: number; wait: number; tone: number; tip: boolean };
type Limb = {
  parent: number;
  children: number[];
  depth: number;
  /** Direction it points in, in radians from straight up. */
  angle: number;
  /** Leaf thoughts it carries, which sets how thick it is. */
  load: number;
  /** Thoughts still to come above it, at most. Short lines get longer branches, so the crown fills out. */
  above: number;
  born: number;
  /** Beat at which it withers, or Infinity. */
  dies: number;
  /** On the way from the trunk to the answer. */
  chosen: boolean;
  leaves: Leaflet[];
};

/** Works out who grows from whom, when each branch withers and where the leaves sit. Limb 0 is the trunk. */
function plant(thoughts: Thought[]) {
  const index = new Map(thoughts.map((t, i) => [t.id, i + 1]));
  const random = seeded(7);
  const limbs: Limb[] = [{ parent: -1, children: [], depth: 0, angle: 0, load: 0, above: 0, born: -1, dies: Infinity, chosen: false, leaves: [] }];
  thoughts.forEach((t, i) => {
    const parent = (t.from && index.get(t.from)) || 0;
    limbs.push({ parent, children: [], depth: limbs[parent].depth + 1, angle: 0, load: 0, above: 0, born: i, dies: Infinity, chosen: false, leaves: [] });
    limbs[parent].children.push(i + 1);
  });
  const tips = (i: number): number[] => (limbs[i].children.length ? limbs[i].children.flatMap(tips) : [i]);
  for (let i = limbs.length - 1; i > 0; i--) limbs[limbs[i].parent].above = Math.max(limbs[limbs[i].parent].above, limbs[i].above + 1);
  const crown = tips(0);
  limbs.forEach((limb, i) => {
    const own = tips(i);
    limb.load = own.length;
    // Tips fan out evenly, and each fork points at the middle of what it carries.
    const at = own.reduce((sum, tip) => sum + crown.indexOf(tip), 0) / own.length;
    limb.angle = i ? (crown.length > 1 ? lerp(-1.12, 1.12, at / (crown.length - 1)) : 0) : 0;
  });
  for (let i = limbs.length - 1; i > 0; i--) {
    const limb = limbs[i];
    if (thoughts[i - 1].dropped) limb.dies = limb.born + 1.7;
    // A fork gives up once everything on it has.
    else if (limb.children.length) limb.dies = Math.max(...limb.children.map((c) => limbs[c].dies)) + 0.3;
  }
  // The trunk outlives whatever happens above it.
  const answer = thoughts.findIndex((t) => t.answer) + 1;
  for (let i = answer; i > 0; i = limbs[i].parent) limbs[i].chosen = true;
  limbs[0].chosen = answer > 0;
  limbs.forEach((limb, i) => {
    if (!i) return;
    const tip = !limb.children.length;
    for (let k = 0; k < (tip ? 46 : 12); k++)
      limb.leaves.push({
        along: tip ? 0.3 + 0.7 * Math.sqrt(random()) : 0.35 + random() * 0.6,
        side: random() < 0.5 ? -1 : 1,
        reach: 7 + random() * (tip ? 36 : 20),
        size: 8 + random() * 6,
        angle: random() * Math.PI * 2,
        wait: random(),
        tone: random(),
        tip,
      });
  });
  return { limbs, answer };
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function createTree(thoughts: Thought[], duration: number, tell: (step: number, progress: number) => void) {
  const { limbs, answer } = plant(thoughts);
  // One beat per thought, then the answer lights up and flowers.
  const end = thoughts.length + 4.2;
  let beat: number | null = null;
  let told = -1;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const petal = (size: number) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(size * 0.42, -size * 0.2, size * 0.4, -size * 0.68, 0, -size);
      ctx.bezierCurveTo(-size * 0.4, -size * 0.68, -size * 0.42, -size * 0.2, 0, 0);
      ctx.fill();
    };
    return {
      draw(f) {
        if (f.still) beat ??= end;
        else beat = Math.min(end, (beat ?? 0) + (f.dt * end) / duration);
        const now = beat;
        begin2d(ctx, f);
        const { width: w, height: h, colors } = f;
        const ground = h - 14;
        const unit = Math.min(h / 420, w / 460);
        const deepest = Math.max(...limbs.map((l) => l.depth));
        const trunk = h * 0.24;
        const rise = (h * 0.58) / deepest;
        const spread = clamp(w / h, 0.62, 1.75);
        const middle = w / 2;

        /** Wind, stronger higher up, plus a gust around the pointer. */
        const blow = ([x, y]: Point): Point => {
          const high = clamp((ground - y) / h) ** 1.6;
          const wind = f.still ? 0 : (Math.sin(f.time * 0.9 + x * 0.006) + Math.sin(f.time * 2.1 + y * 0.012) * 0.4) * 7 * high;
          const dx = x - f.pointer.x, dy = y - f.pointer.y;
          const gust = f.pointer.over * high * Math.exp(-(dx * dx + dy * dy) / 9000) * 26;
          const far = Math.hypot(dx, dy) || 1;
          return [x + wind + (dx / far) * gust, y + (dy / far) * gust];
        };

        const grown = limbs.map((l) => smooth(clamp((now - l.born) / 1.5)));
        const gone = limbs.map((l) => smooth(clamp((now - l.dies) / 1.6)));
        const lit = (i: number) => (limbs[i].chosen ? clamp((now - thoughts.length - 0.4) / 1.6 - limbs[i].depth / (deepest + 1) / 1.6 + 0.2) : 0);
        const bloom = answer ? smooth(clamp((now - thoughts.length - 2) / 2)) : 0;

        // Where each branch ends. Withered ones sag towards the ground.
        const ends: Point[] = [];
        const heading: number[] = [];
        limbs.forEach((l, i) => {
          if (!i) {
            ends.push([middle, ground - trunk]);
            heading.push(0);
            return;
          }
          const from = ends[l.parent];
          const lean = clamp(l.angle + Math.sign(l.angle || 1) * gone[i] * 0.16, -1.9, 1.9);
          const reach = rise * (0.96 + 0.1 * Math.sin(i * 2.7)) * (deepest / (l.depth + l.above)) ** 0.55;
          ends.push([from[0] + Math.sin(lean) * reach * spread * 0.92, from[1] - Math.cos(lean) * reach]);
          heading.push(lean);
        });

        /** A point on branch i, from 0 at its foot to 1 at its tip. */
        const on = (i: number, t: number): Point => {
          const b = ends[i];
          const a: Point = i ? ends[limbs[i].parent] : [middle, ground];
          const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const lead = i ? heading[limbs[i].parent] : 0;
          const p: Point = [a[0] + Math.sin(lead) * long * 0.42, a[1] - Math.cos(lead) * long * 0.42];
          const q: Point = [b[0] - Math.sin(heading[i]) * long * 0.3, b[1] + Math.cos(heading[i]) * long * 0.3];
          const u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
          return [A * a[0] + B * p[0] + C * q[0] + D * b[0], A * a[1] + B * p[1] + C * q[1] + D * b[1]];
        };
        const thick = (i: number) => (2.2 + limbs[i].load ** 0.8 * 2) * unit;

        const bark = mix(colors.background, colors.foreground, 0.82);
        const dead = mix(colors.background, colors.foreground, 0.3);

        /** Draws a branch as a tapering shape, up to `to` of its length. */
        const stroke = (i: number, to: number, from: number, until: number, flare = 0) => {
          const left: Point[] = [], right: Point[] = [];
          for (let k = 0; k <= 16; k++) {
            const t = (k / 16) * to;
            const [x, y] = blow(on(i, t));
            const [nx, ny] = blow(on(i, Math.min(1, t + 0.02)));
            const [px, py] = blow(on(i, Math.max(0, t - 0.02)));
            const long = Math.hypot(nx - px, ny - py) || 1;
            const half = (lerp(from, until, t / Math.max(to, 0.01)) + flare * (1 - t) ** 5) / 2;
            left.push([x - ((ny - py) / long) * half, y + ((nx - px) / long) * half]);
            right.unshift([x + ((ny - py) / long) * half, y - ((nx - px) / long) * half]);
          }
          ctx.beginPath();
          [...left, ...right].forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.fill();
        };

        // The ground, and the shade under the tree.
        const shade = ctx.createLinearGradient(w * 0.04, 0, w * 0.96, 0);
        for (const [at, a] of [[0, 0], [0.5, 0.5], [1, 0]]) shade.addColorStop(at, alpha(colors.muted, a));
        ctx.fillStyle = shade;
        ctx.fillRect(0, ground, w, 1);

        // A soft light behind the answer.
        if (bloom > 0) {
          const [x, y] = blow(ends[answer]);
          const size = Math.min(150 * unit, y + 8) * (0.6 + bloom * 0.4);
          const halo = ctx.createRadialGradient(x, y, 0, x, y, size);
          halo.addColorStop(0, alpha(colors.accent, 0.3 * bloom));
          halo.addColorStop(1, alpha(colors.accent, 0));
          ctx.fillStyle = halo;
          ctx.fillRect(x - size, y - size, size * 2, size * 2);
        }

        const order = limbs.map((_, i) => i).sort((a, b) => Number(limbs[a].chosen) - Number(limbs[b].chosen));
        for (const i of order) {
          if (grown[i] <= 0) continue;
          const l = limbs[i];
          // The straightest branch carries on at full width, so the fork has no step in it.
          const straight = i && Math.abs(heading[i] - heading[l.parent]) < 0.3;
          const foot = i ? (straight ? thick(l.parent) * (l.parent ? 0.92 : 1) : Math.min(thick(i) * 1.2, thick(l.parent))) : thick(0) * 1.35;
          const tip = l.children.length ? thick(i) * (i ? 0.92 : 1) : 1.2 * unit;
          const flare = i ? 0 : thick(0) * 2.6 * grown[0];
          ctx.fillStyle = mix(bark, dead, gone[i]).css;
          stroke(i, grown[i], foot * (0.35 + 0.65 * grown[i]), lerp(1, tip, grown[i]), flare);
          const glow = lit(i);
          if (glow > 0) {
            ctx.fillStyle = colors.accent.css;
            stroke(i, glow, foot * 0.5, lerp(foot, tip, glow) * 0.5, flare * 0.5);
          }
        }

        for (const i of order) {
          const l = limbs[i];
          const flowering = l.chosen && i ? clamp(lit(i) * 1.4 - 0.2) : 0;
          for (const leaf of l.leaves) {
            const open = smooth(clamp((grown[i] - leaf.along * 0.8) * 5 - leaf.wait * 0.4));
            if (open <= 0) continue;
            const [bx, by] = on(i, leaf.along);
            const out = heading[i] + leaf.side * (0.7 + leaf.wait * 0.9);
            // A twig from the branch to the leaf.
            const stem = blow([bx, by]);
            let [x, y] = blow([bx + Math.sin(out) * leaf.reach * unit, by - Math.cos(out) * leaf.reach * unit]);
            // Leaves point away from the branch, give or take.
            const rest = out + (leaf.tone - 0.5) * 1.8;
            let turn = rest + (f.still ? 0 : Math.sin(f.time * 1.7 + leaf.angle * 5) * 0.18);
            let ink = 0.4 + leaf.tone * 0.4;
            // Withered leaves let go one by one and settle on the ground.
            const fall = Math.max(0, now - l.dies - leaf.wait * 2) * 0.9;
            ctx.strokeStyle = mix(bark, dead, gone[i]).css;
            ctx.lineWidth = 0.8 * unit;
            ctx.beginPath();
            ctx.moveTo(stem[0], stem[1]);
            ctx.lineTo(lerp(stem[0], x, open), lerp(stem[1], y, open));
            ctx.stroke();
            if (fall > 0) {
              const drop = Math.min(ground - 2 - y, (fall * 26 + fall * fall * 46) * unit);
              const landed = drop >= ground - 2 - y;
              x += Math.sin(Math.min(drop, ground - 2 - y) * 0.035 + leaf.angle) * 16 * unit + leaf.side * drop * 0.07;
              y += drop;
              turn = landed ? Math.PI / 2 + (leaf.tone - 0.5) * 0.7 : rest + drop * 0.03;
              ink = lerp(ink, 0.26, clamp(fall));
            }
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(turn);
            const tone = mix(colors.background, colors.foreground, ink);
            ctx.fillStyle = flowering > 0 ? mix(tone, mix(colors.accent, colors.background, leaf.tone * 0.55), flowering).css : tone.css;
            petal(leaf.size * unit * open * (1 + flowering * 0.45));
            ctx.restore();
          }
        }

        // The flower itself: three rings of petals that open in turn.
        if (bloom > 0) {
          const [x, y] = blow(ends[answer]);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(0.3 + (f.still ? 0 : Math.sin(f.time * 0.6) * 0.06));
          for (let ring = 0; ring < 3; ring++) {
            const open = smooth(clamp(bloom * 1.8 - ring * 0.35));
            for (let k = 0; k < 8; k++) {
              ctx.save();
              ctx.rotate((k / 8) * Math.PI * 2 + ring * 0.39);
              ctx.fillStyle = mix(colors.accent, ring === 1 ? colors.foreground : colors.background, [0, 0.14, 0.42][ring]).css;
              petal((42 - ring * 10) * unit * open);
              ctx.lineWidth = 1;
              ctx.strokeStyle = alpha(colors.background, 0.5);
              ctx.stroke();
              ctx.restore();
            }
          }
          ctx.beginPath();
          ctx.arc(0, 0, 4.5 * unit * bloom, 0, Math.PI * 2);
          ctx.fillStyle = colors.background.css;
          ctx.fill();
          ctx.restore();
          // Loose petals drifting off.
          for (let k = 0; k < 9 && !f.still; k++) {
            const u = (f.time * 0.11 + k / 9) % 1;
            ctx.save();
            ctx.globalAlpha = Math.sin(u * Math.PI) * bloom * 0.9;
            ctx.translate(x + Math.sin(u * 7 + k * 2) * 26 * unit + (k - 4) * 22 * u * unit, y + u * (ground - y));
            ctx.rotate(u * 9 + k);
            ctx.fillStyle = mix(colors.accent, colors.background, (k % 3) * 0.2).css;
            petal(8 * unit);
            ctx.restore();
          }
        }

        root.querySelectorAll<HTMLElement>("[data-thought]").forEach((el, k) => {
          const [x, y] = blow(on(k + 1, Math.max(grown[k + 1], 0.02)));
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          el.inert = grown[k + 1] <= 0.05;
          el.style.visibility = el.inert ? "hidden" : "visible";
          el.toggleAttribute("data-near-end", x > w * 0.6);
          el.toggleAttribute("data-near-start", x < w * 0.4);
        });
        const step = Math.min(thoughts.length, Math.floor(now + 0.001));
        if (step !== told) tell((told = step), now / end);
        const slider = root.parentElement?.querySelector<HTMLInputElement>("[data-rewind]");
        if (slider && slider.ownerDocument.activeElement !== slider) slider.value = String(now / end);
        else if (slider && !f.still && now < end) slider.value = String(now / end);
      },
    };
  };
  return {
    setup,
    seek(progress: number) {
      beat = progress * end;
      redraw();
    },
  };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ThoughtTree({ question, thoughts, duration = 13, className }: ThoughtTreeProps) {
  const [step, setStep] = React.useState(thoughts.length);
  const [picked, setPicked] = React.useState<number | null>(null);
  const tree = React.useMemo(
    () =>
      createTree(thoughts, duration, (next) => {
        setStep(next);
        setPicked(null);
      }),
    [thoughts, duration],
  );
  const done = step >= thoughts.length;
  const answer = thoughts.findIndex((t) => t.answer);
  const at = picked ?? (done && answer >= 0 ? answer : Math.min(step, thoughts.length - 1));
  const shown = thoughts[at];
  const Icon = shown?.answer ? Flower2 : shown?.dropped ? Leaf : Sprout;

  return (
    <section aria-label={`How it got there: ${question}`} className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <div>
        <Scene setup={tree.setup} label="Tree of thoughts" className="aspect-[4/5] w-full overflow-clip @md:aspect-[4/3] @2xl:aspect-[16/10]">
          <ol>
            {thoughts.map((t, i) => (
              <li key={t.id}>
                <button
                  type="button"
                  data-thought={i}
                  aria-pressed={at === i}
                  onClick={() => setPicked(i)}
                  className="group/bud absolute top-0 left-0 -mt-3 -ml-3 grid size-6 cursor-pointer place-items-center rounded-full hover:z-10 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-2.5 rounded-full border-2 border-background transition-transform group-hover/bud:scale-150 group-focus-visible/bud:scale-150 motion-reduce:transition-none",
                      t.dropped ? "bg-muted" : t.answer ? "bg-accent" : "bg-foreground",
                      at === i && "scale-150 ring-2 ring-accent",
                    )}
                  />
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-full left-1/2 w-max max-w-44 -translate-x-1/2 rounded-control border border-border bg-surface px-2.5 py-1 text-xs leading-snug font-medium text-foreground opacity-0 shadow-ui transition-opacity duration-150 group-hover/bud:opacity-100 group-focus-visible/bud:opacity-100 motion-reduce:transition-none",
                      "group-data-near-end/bud:right-0 group-data-near-end/bud:left-auto group-data-near-end/bud:translate-x-0 group-data-near-start/bud:left-0 group-data-near-start/bud:translate-x-0",
                    )}
                    style={{ borderRadius: "min(var(--control-radius), 10px)" }}
                  >
                    {t.text}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </Scene>
        <div className="mx-auto mt-3 max-w-xl px-1">
          <p className="text-center text-sm text-muted">{question}</p>
          {shown && (
            <div className="mt-2 min-h-16 text-center">
              <p className="leading-snug font-semibold tracking-tight text-balance">
                <Icon aria-hidden className={cn("mr-2 inline size-5 align-[-0.25em]", shown.answer ? "text-accent" : "text-muted")} />
                <span className={cn(shown.dropped && "text-muted line-through decoration-1")}>{shown.text}</span>
              </p>
              {shown.dropped && <p className="mt-0.5 text-sm text-muted">{shown.dropped}</p>}
            </div>
          )}
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              aria-label="Grow it again"
              title="Grow it again"
              onClick={() => tree.seek(0)}
              className={cn("grid size-9 shrink-0 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted transition-colors motion-reduce:transition-none hover:text-foreground motion-reduce:hidden", ring)}
            >
              <RotateCcw aria-hidden className="size-4" />
            </button>
            <input
              data-rewind
              type="range"
              min={0}
              max={1}
              step={0.001}
              defaultValue={1}
              aria-label="Rewind the thinking"
              aria-valuetext={`Thought ${Math.min(step + 1, thoughts.length)} of ${thoughts.length}`}
              onChange={(e) => tree.seek(Number(e.target.value))}
              className={cn("h-6 min-w-0 flex-1 cursor-pointer rounded-control accent-accent", ring)}
            />
            <span className="w-14 text-right text-sm text-muted tabular-nums">
              {Math.min(step + 1, thoughts.length)} / {thoughts.length}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
