"use client";
/**
 * FoldingLoader: eight hinged blocks that keep folding from a cube into a slab and back, with a line of text saying what is happening.
 *
 * Use when: an AI answer, import or report takes more than a couple of seconds and the wait should feel alive.
 *
 * Usage:
 * ```tsx
 * <FoldingLoader steps={["Reading 214 invoices", "Matching payments", "Writing the summary"]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";
import { Scene, mix, type SceneSetup } from "@/lib/scene";
import { compose, createSolids, isDark, spin, view, apply, type Solid, type Vec3 } from "@/lib/solids";

export type FoldingLoaderProps = {
  /** What is happening now. */
  label?: string;
  /** Several lines to move through instead, one every few seconds. It stops on the last one. */
  steps?: string[];
  /** Seconds each step stays up. */
  stepSeconds?: number;
  size?: "sm" | "md" | "lg";
  /** How fast it folds, 1 is normal. */
  speed?: number;
  className?: string;
};

/** Seconds one fold takes, rest included. */
const BEAT = 1.15;
const units: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

type Fold = { moving: boolean[]; hinge: Vec3; axis: Vec3; way: number };

const mean = (list: Vec3[]): Vec3 => [0, 1, 2].map((k) => list.reduce((sum, p) => sum + p[k], 0) / list.length) as Vec3;
const swing = (p: Vec3, { hinge, axis, way }: Fold, angle: number): Vec3 =>
  apply(spin(axis, angle * way), [p[0] - hinge[0], p[1] - hinge[1], p[2] - hinge[2]]).map((v, k) => v + hinge[k]) as Vec3;

/** The nth fold. Even ones open the cube like a book, odd ones close the slab the other way round. */
function plan(blocks: Vec3[], n: number): Fold {
  const across = Math.floor(n / 2) % 3;
  const out = (across + 1) % 3;
  const side = Math.floor(n / 6) % 2 ? -1 : 1;
  const split = n % 2 ? out : across;
  const face = n % 2 ? across : out;
  const middle = mean(blocks);
  const hinge = [...middle] as Vec3;
  hinge[face] += side * (n % 2 ? 0.5 : 1);
  const fold: Fold = { moving: blocks.map((b) => b[split] > middle[split]), hinge, axis: units[(across + 2) % 3], way: 1 };
  // Swing whichever way leads away from the half that stays.
  const half = mean(blocks.filter((_, i) => fold.moving[i]));
  const rest = mean(blocks.filter((_, i) => !fold.moving[i]));
  const gap = (way: number) => Math.hypot(...swing(half, { ...fold, way }, Math.PI / 2).map((v, k) => v - rest[k]));
  if (gap(-1) > gap(1)) fold.way = -1;
  return fold;
}

const folding =
  (speed: number): SceneSetup =>
  (canvas) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    let blocks: Vec3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i & 1) - 0.5, ((i >> 1) & 1) - 0.5, (i >> 2) - 0.5]);
    let n = 0;
    let fold = plan(blocks, 0);
    return {
      draw(f) {
        const beat = (f.time * speed) / BEAT;
        while (n < Math.floor(beat)) {
          blocks = blocks.map((b, i) => (fold.moving[i] ? swing(b, fold, Math.PI) : b).map((v) => Math.round(v * 2) / 2) as Vec3);
          fold = plan(blocks, ++n);
        }
        const t = Math.min(1, (beat % 1) / 0.86);
        // Heavy start, soft landing.
        const angle = Math.PI * (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
        const turn = spin(fold.axis, angle * fold.way);
        const at = blocks.map((b, i) => (fold.moving[i] ? swing(b, fold, angle) : b));
        const middle = mean(at);
        const drift = spin([0, 1, 0], beat * 0.35);
        const { accent, foreground, surface } = f.colors;
        const pale = isDark(f) ? mix(surface, foreground, 0.75) : mix(surface, foreground, 0.12);
        const boxes: Solid[] = at.map((p, i) => ({
          at: apply(drift, [p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]]),
          size: [0.965, 0.965, 0.965],
          round: 0.11,
          turn: fold.moving[i] ? compose(drift, turn) : drift,
          color: [accent, pale, pale, accent, foreground, accent, accent, pale][i].rgb,
          metal: 0.25,
        }));
        solids.draw(f, view(f, { width: 5.3, height: 5.3, lens: 30 }), boxes, { sun: [-0.25, 1, 0.3], reach: 3.2, floor: -2, shadow: isDark(f) ? 0.35 : 0.14 });
      },
      dispose: solids.dispose,
    };
  };

export function FoldingLoader({ label = "Thinking", steps, stepSeconds = 2.6, size = "md", speed = 1, className }: FoldingLoaderProps) {
  const setup = React.useMemo(() => folding(speed), [speed]);
  const reduced = useReducedMotion();
  const [step, setStep] = React.useState(0);
  const count = steps?.length ?? 0;
  React.useEffect(() => {
    if (step >= count - 1) return;
    const timer = setTimeout(() => setStep(step + 1), stepSeconds * 1000);
    return () => clearTimeout(timer);
  }, [step, count, stepSeconds]);
  const text = steps?.[Math.min(step, count - 1)] ?? label;

  return (
    <div className={cn("inline-flex max-w-full items-center text-foreground", size === "sm" ? "gap-1" : "flex-col gap-1", className)}>
      <style href="sd-folding-loader" precedence="default">{`
        @keyframes sd-folding-in { from { opacity: 0; transform: translateY(0.6em) rotateX(-70deg); } }
        @keyframes sd-folding-shine { from { background-position: 130% 0; } to { background-position: -130% 0; } }
      `}</style>
      <Scene
        setup={setup}
        pitch={0.55}
        stillTime={(BEAT * 2.4) / speed}
        fallback={<div className="absolute inset-[30%] animate-pulse rounded-ui bg-accent motion-reduce:animate-none" />}
        className={cn(size !== "lg" && "shrink-0", { sm: "size-16 [&>button]:hidden", md: "size-44", lg: "aspect-square w-72 max-w-full" }[size])}
      />
      <p role="status" className={cn("font-medium perspective-[400px]", { sm: "text-sm", md: "text-base", lg: "text-xl tracking-tight" }[size])}>
        <span
          key={text}
          className="relative inline-block origin-bottom"
          style={reduced ? undefined : { animation: "sd-folding-in 420ms cubic-bezier(0.2, 0.9, 0.3, 1) both" }}
        >
          {text}
          <span
            aria-hidden
            data-text={text}
            className="absolute inset-0 bg-[linear-gradient(100deg,transparent_38%,var(--accent)_50%,transparent_62%)] bg-size-[220%_100%] bg-clip-text text-transparent before:content-[attr(data-text)] motion-reduce:hidden"
            style={{ animation: "sd-folding-shine 2.4s linear infinite" }}
          />
        </span>
      </p>
    </div>
  );
}
