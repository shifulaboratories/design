"use client";
/**
 * FaceRating: a rating slider with a face that feels it. Drag from the bottom to the top and it goes
 * from tears to a huge grin, changing colour, squashing as it moves and watching your cursor.
 *
 * Use when: asking how something went, like support, a delivery, a class or a stay, and you want people to answer.
 *
 * Usage:
 * ```tsx
 * <FaceRating label="How was your stay?" onValueChange={setScore} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp, usePointer } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

const DEFAULT_LEVELS = ["Awful", "Not great", "Fine", "Good", "Loved it"];

/** One feature at five moods, from miserable to delighted, blended in between. */
const at = (mood: number, points: number[]) => {
  const p = clamp(mood) * (points.length - 1);
  const i = Math.min(Math.floor(p), points.length - 2);
  return lerp(points[i], points[i + 1], p - i);
};
const n = (v: number) => v.toFixed(2);

export type FaceRatingProps = {
  label: string;
  /** Names for each score, worst first. Their number sets the scale. */
  levels?: string[];
  /** From 1 to the number of levels. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Field name, to send the score with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function FaceRating({ label, levels = DEFAULT_LEVELS, value, defaultValue, onValueChange, name, disabled, className }: FaceRatingProps) {
  const id = React.useId();
  const count = levels.length;
  const [inner, setInner] = React.useState(defaultValue ?? Math.ceil(count / 2));
  const score = clamp(value ?? inner, 1, count);
  const mood = (score - 1) / (count - 1 || 1);

  const root = React.useRef<HTMLDivElement>(null);
  const svg = React.useRef<SVGSVGElement>(null);
  const look = React.useRef({ x: 0, y: 0 });
  const part = (key: string) => svg.current?.querySelector<SVGElement>(`[data-part="${key}"]`);

  const spring = useSpring(
    { mood, hop: 0, blink: 0 },
    (now, speed) => {
      if (!svg.current || !root.current) return;
      const m = now.mood;
      root.current.style.setProperty("--bad", `${n(clamp(1 - m * 2) * 100)}%`);
      root.current.style.setProperty("--good", `${n(clamp(m * 2 - 1) * 100)}%`);
      root.current.style.setProperty("--at", String(clamp(m)));

      // Rushing between moods stretches the head sideways, like jelly being pushed.
      const rush = clamp(speed.mood / 9, -0.16, 0.16);
      const tall = 1 + clamp(now.hop / 90, -0.16, 0.2) - Math.abs(rush) * 0.5;
      part("head")!.setAttribute("transform", `translate(0 ${n(-Math.max(now.hop, 0))}) translate(0 92) skewX(${n(-rush * 40)}) scale(${n(1 / Math.sqrt(tall))} ${n(tall)}) translate(0 -92)`);
      part("shadow")!.setAttribute("transform", `translate(0 104) scale(${n(1 - Math.max(now.hop, 0) / 90)})`);

      // The features slide over the ball as it turns to look.
      const [lx, ly] = [look.current.x, look.current.y + at(m, [0.35, 0.18, 0, -0.05, -0.12])];
      part("face")!.setAttribute("transform", `translate(${n(lx * 13)} ${n(ly * 11)}) scale(${n(1 - Math.abs(lx) * 0.05)} 1)`);
      for (const [key, side] of [["left", -1], ["right", 1]] as const) {
        const open = at(m, [0.72, 0.7, 0.92, 1, 0.86]) * (1 - clamp(now.blink));
        part(`eye-${key}`)!.setAttribute("transform", `translate(${n(side * 27)} -16) scale(1 ${n(Math.max(open, 0.06))})`);
        part(`pupil-${key}`)!.setAttribute("transform", `translate(${n(lx * 6)} ${n(ly * 7 + at(m, [3, 2, 0, 0, -1]))}) scale(${n(at(m, [0.95, 0.85, 0.9, 1.05, 1.3]))})`);
        // A cheek pushes the lower lid up when it smiles.
        part(`cheek-${key}`)!.setAttribute("transform", `translate(0 ${n(at(m, [34, 34, 31, 27, 19]))})`);
        const [inY, outY] = [at(m, [-50, -45, -40, -45, -52]), at(m, [-36, -39, -41, -46, -50])];
        part(`brow-${key}`)!.setAttribute("d", `M${n(side * 14)} ${n(inY)}Q${n(side * 28)} ${n((inY + outY) / 2 - at(m, [1, 1, 2, 5, 9]))} ${n(side * 42)} ${n(outY)}`);
      }

      // The mouth is an upper and a lower lip. Together they are a line; apart, a grin or a wail.
      const wide = at(m, [27, 21, 20, 30, 40]);
      const edge = at(m, [47, 40, 32, 24, 16]);
      const upper = edge + at(m, [-32, -15, 1, 17, 7]);
      const lower = edge + at(m, [-9, -13, 3, 24, 68]);
      const lips = `M${n(-wide)} ${n(edge)}Q0 ${n(upper)} ${n(wide)} ${n(edge)}Q0 ${n(lower)} ${n(-wide)} ${n(edge)}Z`;
      for (const key of ["mouth", "mouth-clip", "lips"]) part(key)!.setAttribute("d", lips);
      part("teeth")!.setAttribute("transform", `translate(0 ${n((edge + upper) / 2 - 6)})`);
      part("tongue")!.setAttribute("transform", `translate(0 ${n((edge + lower) / 2 + 6)})`);
      part("blush")!.setAttribute("opacity", n(at(m, [0, 0, 0, 0.35, 0.85])));
      part("tears")!.setAttribute("opacity", n(clamp(1 - m * 5)));
    },
    { stiffness: 210, damping: 14, perValue: { hop: { stiffness: 260, damping: 11 }, blink: { stiffness: 900, damping: 50 } } },
  );

  React.useEffect(() => {
    if (Math.abs(spring.values.mood - mood) < 0.001) return;
    spring.to({ mood });
    // Delight jumps. Misery slumps.
    spring.kick({ hop: at(mood, [-90, -40, 60, 170, 330]) });
  }, [spring, mood]);

  usePointer(root, ({ x, y, active }) => {
    look.current = { x: (x - 0.5) * 2 * active, y: (y - 0.3) * 1.5 * active };
    spring.jump({});
  });

  /** Now and then it blinks, but only while someone is there to see it. */
  const blinker = React.useRef(0);
  const blink = () => {
    spring.to({ blink: 1 });
    window.setTimeout(() => spring.to({ blink: 0 }), 90);
  };
  React.useEffect(() => () => clearInterval(blinker.current), []);

  return (
    <div
      ref={root}
      onPointerEnter={() => {
        clearInterval(blinker.current);
        blinker.current = window.setInterval(blink, 2600);
      }}
      onPointerLeave={() => clearInterval(blinker.current)}
      className={cn(
        "w-full text-center text-foreground [--tone:color-mix(in_oklab,color-mix(in_oklch,#ffc63d,#5b8def_var(--bad)),#ff8a3d_var(--good))]",
        disabled && "opacity-50",
        className,
      )}
      style={{ "--bad": `${clamp(1 - mood * 2) * 100}%`, "--good": `${clamp(mood * 2 - 1) * 100}%`, "--at": mood } as React.CSSProperties}
    >
      <label htmlFor={id} className="display block text-2xl">
        {label}
      </label>
      <svg ref={svg} aria-hidden viewBox="-120 -124 240 240" className="mx-auto mt-2 block w-full max-w-60 overflow-visible">
        <defs>
          <radialGradient id={`${id}-ball`} cx="0.36" cy="0.26" r="0.82">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.22" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.78" stopColor="#5a1500" stopOpacity="0.16" />
            <stop offset="1" stopColor="#3a0c00" stopOpacity="0.5" />
          </radialGradient>
          <radialGradient id={`${id}-shade`}>
            <stop offset="0" stopColor="#000" stopOpacity="0.4" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-blush`}>
            <stop offset="0" stopColor="#ff4d5e" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ff4d5e" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${id}-mouth`}>
            <path data-part="mouth-clip" d="" />
          </clipPath>
          <clipPath id={`${id}-eye`}>
            <ellipse rx="15" ry="18" />
          </clipPath>
        </defs>
        <g data-part="shadow" transform="translate(0 104)">
          <ellipse rx="78" ry="11" fill={`url(#${id}-shade)`} />
        </g>
        <g data-part="head">
          <circle r="94" style={{ fill: "var(--tone)" }} />
          <circle r="94" fill={`url(#${id}-ball)`} />
          <g data-part="face">
            <g data-part="blush" opacity="0">
              <circle cx="-56" cy="18" r="22" fill={`url(#${id}-blush)`} />
              <circle cx="56" cy="18" r="22" fill={`url(#${id}-blush)`} />
            </g>
            {(["left", "right"] as const).map((side) => (
              <g key={side}>
                <g data-part={`eye-${side}`}>
                  <g clipPath={`url(#${id}-eye)`}>
                    <ellipse rx="15" ry="18" fill="#fff" />
                    <g data-part={`pupil-${side}`}>
                      <circle r="8.5" fill="#24150f" />
                      <circle cx="-3" cy="-3.4" r="3" fill="#fff" />
                      <circle cx="3" cy="3" r="1.4" fill="#fff" opacity="0.8" />
                    </g>
                    <g data-part={`cheek-${side}`}>
                      <ellipse rx="24" ry="14" style={{ fill: "color-mix(in oklab, var(--tone) 90%, #fff)" }} />
                    </g>
                  </g>
                </g>
                <path data-part={`brow-${side}`} d="" fill="none" stroke="#3b2118" strokeWidth="6.5" strokeLinecap="round" />
              </g>
            ))}
            <path data-part="mouth" d="" fill="#5b1220" />
            <g clipPath={`url(#${id}-mouth)`}>
              <g data-part="tongue">
                <ellipse rx="22" ry="13" fill="#ff6b7d" />
              </g>
              <g data-part="teeth">
                <rect x="-44" y="-2" width="88" height="15" rx="5" fill="#fff" />
              </g>
            </g>
            <path data-part="lips" d="" fill="none" stroke="#3b1a16" strokeWidth="5.5" strokeLinejoin="round" />
            <g data-part="tears" opacity="0" fill="#bfe6ff" stroke="#fff" strokeWidth="1">
              <path d="M-36 4C-42 14 -45 19 -45 25A8 8 0 0 0 -29 25C-29 19 -32 13 -36 4Z" />
              <path d="M38 14C34 21 32 25 32 29A6 6 0 0 0 44 29C44 25 42 21 38 14Z" />
            </g>
          </g>
        </g>
      </svg>
      <output htmlFor={id} className="mt-3 block text-lg font-medium">
        {levels[score - 1]}
      </output>
      <div className="relative mx-auto mt-2 h-12 w-full max-w-80">
        <div aria-hidden className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/12 shadow-[inset_0_1px_2px_rgb(0_0_0/0.2)]">
          <div className="h-full bg-(--tone)" style={{ width: "calc(20px + (100% - 40px) * var(--at))" }} />
        </div>
        {levels.map((l, i) => (
          <span key={l} aria-hidden className="absolute top-1/2 -mt-[3px] -ml-[3px] size-1.5 rounded-full bg-foreground/35" style={{ left: `calc(20px + (100% - 40px) * ${i / (count - 1 || 1)})` }} />
        ))}
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 -mt-5 -ml-5 size-10 rounded-full border-4 border-white bg-(--tone) shadow-[0_5px_12px_-2px_rgb(0_0_0/0.45),0_0_0_1px_rgb(0_0_0/0.08)]"
          style={{ left: "calc(20px + (100% - 40px) * var(--at))" }}
        />
        <input
          id={id}
          name={name}
          type="range"
          min={1}
          max={count}
          step={1}
          value={score}
          disabled={disabled}
          aria-valuetext={levels[score - 1]}
          onChange={(e) => {
            const next = Number(e.target.value);
            navigator.vibrate?.(4);
            setInner(next);
            onValueChange?.(next);
          }}
          className="absolute inset-0 m-0 size-full cursor-grab touch-pan-y appearance-none rounded-pill bg-transparent active:cursor-grabbing disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-moz-range-thumb]:size-10 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-transparent"
        />
      </div>
    </div>
  );
}
