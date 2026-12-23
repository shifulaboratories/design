"use client";
/**
 * SunSlider: pick a time of day by moving the sun. The sky, hills and lake change with it, the sun
 * sinks behind the ridge at dusk and comes back as the moon, and the windows of the cabin light up.
 *
 * Use when: someone chooses a time and how it feels matters, like a delivery slot, a wake-up time, a booking or a light schedule.
 *
 * Usage:
 * ```tsx
 * <SunSlider label="Pickup time" defaultValue={18 * 60} step={15} onValueChange={setMinutes} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { seeded } from "@/lib/scene";
import { useSpring } from "@/lib/spring";

type Rgb = [number, number, number];
const hex = (s: string): Rgb => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as Rgb;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c: Rgb, a = 1) => `rgb(${c[0].toFixed(0)} ${c[1].toFixed(0)} ${c[2].toFixed(0)} / ${a.toFixed(3)})`;

/** Sky from top to horizon, the light on the land, and how high the sun is when it looks like that. */
const skies = [
  { sun: -0.45, top: "#070b22", mid: "#111a3f", low: "#243063", land: "#0b1230" },
  { sun: -0.18, top: "#101642", mid: "#3a3a7c", low: "#8a5c94", land: "#141a3e" },
  { sun: 0.0, top: "#2b3678", mid: "#a45f96", low: "#ff9c6b", land: "#2b2450" },
  { sun: 0.16, top: "#4a72bd", mid: "#e2a5a0", low: "#ffd28f", land: "#47466e" },
  { sun: 0.42, top: "#3f8edb", mid: "#8cc4ee", low: "#e3efe9", land: "#3f7468" },
  { sun: 1.0, top: "#2a80dc", mid: "#6fb6f0", low: "#d2ecf8", land: "#3d8562" },
].map((s) => ({ sun: s.sun, top: hex(s.top), mid: hex(s.mid), low: hex(s.low), land: hex(s.land) }));

function skyAt(sun: number) {
  let i = 0;
  while (i < skies.length - 2 && sun > skies[i + 1].sun) i++;
  const [a, b] = [skies[i], skies[i + 1]];
  const t = clamp((sun - a.sun) / (b.sun - a.sun));
  return { top: blend(a.top, b.top, t), mid: blend(a.mid, b.mid, t), low: blend(a.low, b.low, t), land: blend(a.land, b.land, t) };
}

const roll = seeded(7);
const stars = Array.from({ length: 110 }, () => ({ x: roll(), y: roll() ** 1.4, r: 0.4 + roll() ** 4 * 1.3, a: 0.35 + roll() * 0.65 }));
const glints = Array.from({ length: 46 }, () => ({ x: roll() - 0.5, y: roll(), w: roll() }));
const clouds = [
  { x: 0.16, y: 0.26, s: 1 },
  { x: 0.6, y: 0.16, s: 0.7 },
  { x: 0.86, y: 0.36, s: 1.15 },
];
/** Outline of a range of hills. `bumps` are wavelengths and heights. */
const ridge = (x: number, bumps: number[][], shift: number) => bumps.reduce((y, [wave, tall]) => y + Math.sin(x / wave + shift) * tall, 0);

/** Draws the whole view for a time in hours. `at` is how far along the slider the sun or moon is, from 0 to 1. */
function paint(ctx: CanvasRenderingContext2D, w: number, h: number, hours: number, at: number) {
  const shore = h * 0.76;
  const horizon = h * 0.6;
  const sun = Math.sin(((hours - 6) / 12) * Math.PI);
  const sky = skyAt(sun);
  const night = clamp((-sun - 0.05) * 4);
  const x = HANDLE / 2 + at * (w - HANDLE);
  const peak = horizon - 34;
  const sunY = horizon + 26 - Math.max(sun, -0.4) * (peak + 16);
  const moonY = horizon + 26 + Math.min(sun, 0.4) * (peak + 6);

  const air = ctx.createLinearGradient(0, 0, 0, shore);
  air.addColorStop(0, css(sky.top));
  air.addColorStop(0.55, css(sky.mid));
  air.addColorStop(0.86, css(sky.low));
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, w, shore);

  if (night > 0) {
    ctx.fillStyle = "#fff";
    for (const s of stars) {
      ctx.globalAlpha = night * s.a;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * horizon, s.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const disc = (cy: number, r: number, inner: string, glow: Rgb, wide: number, strength: number) => {
    const halo = ctx.createRadialGradient(x, cy, r * 0.6, x, cy, wide);
    halo.addColorStop(0, css(glow, strength));
    halo.addColorStop(0.3, css(glow, strength * 0.36));
    halo.addColorStop(1, css(glow, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, 7);
    ctx.fill();
  };
  const low = 1 - clamp(Math.abs(sun) * 1.8);
  if (sun > -0.35) {
    // Near the horizon the sun swells and reddens.
    const tint = blend([255, 246, 214], [255, 150, 84], low);
    disc(sunY, 21 + low * 5, css(blend([255, 253, 240], [255, 214, 150], low)), tint, Math.max(w, h) * (0.34 + low * 0.3), 0.75);
  }
  if (sun < 0.35) {
    disc(moonY, 19, "#eef0fb", [190, 205, 255], h * 0.5, 0.36 * clamp(night + 0.25));
    ctx.fillStyle = "rgb(150 160 200 / 0.4)";
    for (const [dx, dy, r] of [[-6, -4, 4.6], [5, 3, 3.4], [-3, 8, 2.6], [8, -8, 2]]) {
      ctx.beginPath();
      ctx.arc(x + dx, moonY + dy, r, 0, 7);
      ctx.fill();
    }
  }

  // Clouds, lit from wherever the sun is.
  const cloud = blend(blend(sky.low, [255, 255, 255], clamp(sun) * 0.75), sky.mid, night * 0.75);
  for (const c of clouds) {
    const [cx, cy, s] = [c.x * w + (at - 0.5) * -26 * c.s, c.y * horizon, c.s * Math.min(1, w / 460)];
    const soft = ctx.createLinearGradient(0, cy - 18 * s, 0, cy + 12 * s);
    soft.addColorStop(0, css(cloud, 0.85 - night * 0.7));
    soft.addColorStop(1, css(blend(cloud, sky.mid, 0.35), 0.6 - night * 0.5));
    ctx.fillStyle = soft;
    ctx.beginPath();
    for (const [dx, dy, r] of [[-34, 2, 10], [-18, -5, 15], [2, -9, 19], [22, -3, 14], [37, 3, 9]]) {
      ctx.moveTo(cx + (dx + r) * s, cy + dy * s);
      ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 7);
    }
    ctx.roundRect(cx - 45 * s, cy + 1 * s, 92 * s, 11 * s, 5.5 * s);
    ctx.fill("nonzero");
  }

  // Three ranges, each darker and nearer. The sun goes down behind them.
  const ranges = [
    { y: horizon + 8, bumps: [[61, 13], [23, 6], [139, 11]], shift: 1, near: 0.3 },
    { y: horizon + 24, bumps: [[87, 13], [31, 5]], shift: 3.4, near: 0.62 },
    { y: horizon + 42, bumps: [[120, 9], [44, 4]], shift: 5.2, near: 0.95 },
  ];
  for (const r of ranges) {
    const tone = blend(sky.low, sky.land, r.near);
    const fill = ctx.createLinearGradient(0, r.y - 26, 0, shore);
    fill.addColorStop(0, css(tone));
    fill.addColorStop(1, css(blend(tone, sky.low, (1 - r.near) * 0.55)));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, shore + 1);
    for (let px = 0; px <= w + 4; px += 4) ctx.lineTo(px, r.y - ridge(px, r.bumps, r.shift));
    ctx.lineTo(w, shore + 1);
    ctx.fill();
  }

  // The lake holds the sky upside down.
  const water = ctx.createLinearGradient(0, shore, 0, h);
  water.addColorStop(0, css(blend(sky.low, sky.land, 0.3)));
  water.addColorStop(0.5, css(blend(sky.mid, sky.land, 0.32)));
  water.addColorStop(1, css(blend(sky.top, sky.land, 0.35)));
  ctx.fillStyle = water;
  ctx.fillRect(0, shore, w, h - shore);
  const shine: Rgb = sun > 0 ? blend([255, 252, 235], [255, 178, 110], low) : [205, 216, 255];
  const strength = 0.25 + 0.6 * clamp(Math.abs(sun) * 5);
  for (const g of glints) {
    const depth = g.y ** 1.3;
    ctx.fillStyle = css(shine, strength * (1 - depth * 0.6) * (0.4 + g.w * 0.6));
    const wide = (8 + g.w * 26) * (0.5 + depth);
    ctx.beginPath();
    ctx.roundRect(x + g.x * (24 + depth * 74) - wide / 2, shore + 3 + depth * (h - shore - 5), wide, 1.3 + depth * 1.4, 1);
    ctx.fill();
  }

  // The near bank, with pines and a cabin.
  const dark = blend(blend(sky.land, [8, 14, 26], 0.55), sky.low, 0.05);
  ctx.fillStyle = css(dark);
  const pine = (px: number, tall: number) => {
    const base = shore + 5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const [top, bottom, half] = [base - tall + i * tall * 0.19, base - tall + (i + 2) * tall * 0.2, tall * (0.1 + i * 0.045)];
      ctx.moveTo(px, top);
      ctx.lineTo(px + half, bottom);
      ctx.lineTo(px - half, bottom);
    }
    ctx.rect(px - 1.5, base - tall * 0.2, 3, tall * 0.2);
    ctx.fill();
  };
  ctx.beginPath();
  ctx.ellipse(w * 0.21, shore + 7, Math.min(w * 0.3, 150), 11, 0, 0, 7);
  ctx.fill();
  const home = w * 0.21;
  for (const [dx, tall] of [[-82, 40], [-66, 56], [-50, 36], [44, 50], [60, 70], [78, 46]]) pine(home + dx * Math.min(1, w / 420), tall);
  ctx.beginPath();
  ctx.moveTo(home - 32, shore - 19);
  ctx.lineTo(home, shore - 41);
  ctx.lineTo(home + 32, shore - 19);
  ctx.fill();
  ctx.fillRect(home - 25, shore - 21, 50, 25);
  ctx.fillRect(home + 11, shore - 42, 7, 16);
  const lamp = clamp(0.35 - sun * 2.2);
  if (lamp > 0) {
    const warm = ctx.createRadialGradient(home, shore - 9, 2, home, shore - 9, 74);
    warm.addColorStop(0, `rgb(255 190 95 / ${0.5 * lamp})`);
    warm.addColorStop(1, "rgb(255 190 95 / 0)");
    ctx.fillStyle = warm;
    ctx.fillRect(home - 80, shore - 80, 160, 150);
  }
  ctx.fillStyle = css(blend(blend(dark, sky.low, 0.35), [255, 208, 120], lamp));
  for (const px of [-17, 6]) ctx.fillRect(home + px, shore - 14, 11, 9);
  ctx.fillStyle = `rgb(255 205 120 / ${0.45 * lamp})`;
  for (let i = 0; i < 5; i++) ctx.fillRect(home - 17 + (i % 2) * 2, shore + 19 + i * 5, 34 - i * 4, 1.4);
}

/** Size of the area that grabs the sun, in pixels. */
const HANDLE = 56;

const clock = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  return `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
};

export type SunSliderProps = {
  label: string;
  /** Minutes after midnight, so 7:30 AM is 450. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (minutes: number) => void;
  /** Earliest and latest time, in minutes after midnight. */
  min?: number;
  max?: number;
  /** Minutes between two choices. */
  step?: number;
  /** Turns minutes into the time shown. 12-hour clock by default. */
  format?: (minutes: number) => string;
  /** Field name, to send the minutes with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function SunSlider({ label, value, defaultValue = 540, onValueChange, min = 0, max = 1425, step = 15, format = clock, name, disabled, className }: SunSliderProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultValue);
  const current = clamp(value ?? inner, min, max);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const span = max - min || 1;

  const draw = React.useCallback(
    (minutes: number) => {
      const c = canvas.current;
      if (!c || !c.clientWidth) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const [w, h] = [c.clientWidth, c.clientHeight];
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(ctx, w, h, minutes / 60, clamp((minutes - min) / span));
    },
    [min, span],
  );
  // Close behind the finger while dragging; a click far away lets the hours sweep past.
  const spring = useSpring({ minutes: current }, (now) => draw(now.minutes), { stiffness: 170, damping: 26 });
  React.useEffect(() => spring.to({ minutes: current }), [spring, current]);
  React.useEffect(() => {
    const sized = new ResizeObserver(() => draw(spring.values.minutes));
    sized.observe(canvas.current!);
    return () => sized.disconnect();
  }, [draw, spring]);

  return (
    <div className={cn("w-full overflow-hidden rounded-ui border border-border bg-surface text-foreground shadow-ui", disabled && "opacity-50", className)}>
      <div className="relative h-64 bg-[#6fb6f0] has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-accent">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <input
          id={id}
          name={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={current}
          disabled={disabled}
          aria-valuetext={format(current)}
          onChange={(e) => {
            const next = Number(e.target.value);
            setInner(next);
            onValueChange?.(next);
          }}
          className="absolute inset-0 m-0 size-full cursor-grab touch-pan-y appearance-none bg-transparent outline-none active:cursor-grabbing disabled:cursor-not-allowed [&::-moz-range-thumb]:h-64 [&::-moz-range-thumb]:w-14 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-64 [&::-webkit-slider-thumb]:w-14 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-transparent"
        />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4">
        <label htmlFor={id} className="text-sm text-muted">
          {label}
        </label>
        <output htmlFor={id} className="display text-2xl whitespace-nowrap tabular-nums">
          {format(current)}
        </output>
      </div>
    </div>
  );
}
