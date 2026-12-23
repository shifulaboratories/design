"use client";
/**
 * GlassSlider: a slider whose handle is a droplet. It turns to clear glass when you press it, bends
 * the track underneath, and stretches as it slides.
 *
 * Use when: a setting should feel good to adjust, like volume, brightness, a budget or a price range.
 *
 * Usage:
 * ```tsx
 * <GlassSlider label="Volume" defaultValue={60} format={(v) => `${v}%`} onValueChange={setVolume} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { glassRim, useGlass } from "@/lib/glass";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type GlassSliderProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Turns the number into the text beside the label, like "60%" or "$1,200". */
  format?: (value: number) => string;
  /** Small icon at the low end of the track. */
  start?: React.ReactNode;
  /** Small icon at the high end of the track. */
  end?: React.ReactNode;
  /** Number of marks under the track. 0 hides them. */
  ticks?: number;
  disabled?: boolean;
  className?: string;
};

/** Droplet width in pixels. The track positions below depend on it. */
const DROP = 58;

export function GlassSlider({
  label,
  value,
  defaultValue = 50,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  format = String,
  start,
  end,
  ticks = 0,
  disabled,
  className,
}: GlassSliderProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultValue);
  const current = clamp(value ?? inner, min, max);
  const at = (current - min) / (max - min || 1);

  const rail = React.useRef<HTMLDivElement>(null);
  const fill = React.useRef<HTMLDivElement>(null);
  const mover = React.useRef<HTMLDivElement>(null);
  const drop = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  useGlass(drop, { edge: 17, bend: 22, blur: 0, dispersion: 0.4 });

  const spring = useSpring(
    { at, press: 0 },
    (now, speed) => {
      if (!mover.current || !fill.current || !drop.current || !body.current || !rail.current) return;
      const place = clamp(now.at, -0.015, 1.015) * 100;
      mover.current.style.transform = `translateX(${place}%)`;
      fill.current.style.transform = `translateX(${place}%)`;
      const pull = clamp(Math.abs(speed.at * rail.current.offsetWidth) / 5200, 0, 0.32);
      const grow = 1 + now.press * 0.22;
      drop.current.style.transform = `scale(${grow * (1 + pull)}, ${grow * (1 - pull * 0.55)})`;
      body.current.style.opacity = String(1 - clamp(now.press) * 0.94);
    },
    { stiffness: 520, damping: 30, perValue: { press: { stiffness: 380, damping: 16 } } },
  );
  React.useEffect(() => spring.to({ at }), [spring, at]);

  const lift = () => !disabled && spring.to({ press: 1 });
  const rest = () => spring.to({ press: 0 });

  return (
    <div className={cn("w-full text-foreground", disabled && "opacity-50", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <output htmlFor={id} className="text-sm text-muted tabular-nums">
          {format(current)}
        </output>
      </div>
      <div className="flex items-center gap-3">
        {start && <span aria-hidden className="text-muted [&_svg]:size-4">{start}</span>}
        <div ref={rail} className="relative h-11 min-w-0 flex-1">
          <div aria-hidden className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-pill bg-foreground/12 shadow-[inset_0_1px_2px_rgb(0_0_0/0.18)]">
            {/* As wide as the droplet's travel, so moving it by 100% covers the whole track. */}
            <div ref={fill} className="absolute inset-y-0 left-0" style={{ width: `calc(100% - ${DROP}px)`, transform: `translateX(${at * 100}%)` }}>
              <div className="absolute inset-y-0 w-[200vw] bg-accent" style={{ right: `calc(100% - ${DROP / 2}px)` }} />
            </div>
          </div>
          {ticks > 1 && (
            <div aria-hidden className="absolute bottom-0 flex justify-between" style={{ insetInline: DROP / 2 }}>
              {Array.from({ length: ticks }, (_, i) => (
                <span key={i} className="-mx-px h-1.5 w-0.5 rounded-full bg-foreground/30" />
              ))}
            </div>
          )}
          <input
            id={id}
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
            onPointerDown={lift}
            onPointerUp={rest}
            onPointerCancel={rest}
            onBlur={rest}
            className="peer absolute inset-0 z-10 m-0 size-full cursor-grab appearance-none rounded-pill bg-transparent active:cursor-grabbing disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent [&::-moz-range-thumb]:h-11 [&::-moz-range-thumb]:w-[58px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-11 [&::-webkit-slider-thumb]:w-[58px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-transparent"
          />
          {/* The mover is wider than the droplet and slides past the end, which would make a phone scroll sideways. */}
          <div aria-hidden className="pointer-events-none absolute -inset-x-4 inset-y-0 overflow-x-clip">
            <div
              ref={mover}
              className="absolute inset-y-0 left-4 flex items-center"
              style={{ width: `calc(100% - ${DROP + 32}px)`, transform: `translateX(${at * 100}%)` }}
            >
              <div
                ref={drop}
                className="relative h-9 shrink-0 rounded-full shadow-[0_6px_16px_-4px_rgb(0_0_0/0.35),0_1px_3px_rgb(0_0_0/0.25)]"
                style={{ width: DROP }}
              >
                <div ref={body} className="absolute inset-0 rounded-full bg-linear-to-b from-white to-[#e9e9ee]" />
                <div className={cn("absolute inset-0 rounded-full", glassRim)} />
                <div className="absolute inset-x-3 top-[3px] h-2 rounded-full bg-linear-to-b from-white/80 to-transparent" />
              </div>
            </div>
          </div>
        </div>
        {end && <span aria-hidden className="text-muted [&_svg]:size-4">{end}</span>}
      </div>
    </div>
  );
}
