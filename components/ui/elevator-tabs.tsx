"use client";
/**
 * ElevatorTabs: tabs as floors in a lift. Press a floor and the doors shut, light streams past the
 * windows, the needle swings round and the doors open on the next view.
 *
 * Use when: three to six views form a sequence or a stack, like plans, project stages, storeys or a tour.
 *
 * Usage:
 * ```tsx
 * <ElevatorTabs
 *   label="Building"
 *   floors={[
 *     { label: "Lobby", content: <Lobby /> },
 *     { label: "Studios", content: <Studios /> },
 *     { label: "Roof", content: <Roof /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, lerp, useReducedMotion } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type ElevatorFloor = {
  /** Name of the floor. Must be unique. */
  label: string;
  /** What its button and the dial say. Defaults to its number, with G for the first. */
  short?: string;
  content: React.ReactNode;
};

export type ElevatorTabsProps = {
  /** Bottom to top, three to six. */
  floors: ElevatorFloor[];
  /** Names the tabs for screen readers. */
  label: string;
  defaultIndex?: number;
  onChange?: (index: number) => void;
  /** Seconds per floor, on top of the doors. */
  ride?: number;
  className?: string;
  /** Size of the doorway. Give it a height. */
  doorwayClassName?: string;
};

/** Brushed metal made from the theme's own greys. */
const metal = (angle: number) => ({
  background: `repeating-linear-gradient(${angle}deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 3px), linear-gradient(${angle + 90}deg, color-mix(in oklab, var(--surface-2), var(--foreground) 24%), color-mix(in oklab, var(--surface-2), var(--foreground) 9%) 38%, color-mix(in oklab, var(--surface-2), white 30%) 52%, color-mix(in oklab, var(--surface-2), var(--foreground) 14%) 70%, color-mix(in oklab, var(--surface-2), var(--foreground) 28%))`,
});
const SWEEP = 104;

export function ElevatorTabs({ floors, label, defaultIndex = 0, onChange, ride = 0.24, className, doorwayClassName }: ElevatorTabsProps) {
  const id = React.useId();
  const reduced = useReducedMotion();
  const count = floors.length;
  const [index, setIndex] = React.useState(defaultIndex);
  const [shown, setShown] = React.useState(defaultIndex);
  const [riding, setRiding] = React.useState(false);
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const doorRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const car = React.useRef<HTMLDivElement>(null);
  const needle = React.useRef<HTMLSpanElement>(null);
  const lights = React.useRef<(HTMLSpanElement | null)[]>([]);
  const goal = React.useRef(defaultIndex);
  const trip = React.useRef({ on: false, timer: 0, loop: null as ReturnType<typeof createLoop> | null });
  /** The floor the car is at. Halfway between two while it rides. */
  const level = React.useRef(defaultIndex);

  const short = (i: number) => floors[i].short ?? (i ? String(i) : "G");
  const angle = (at: number) => (count > 1 ? at / (count - 1) - 0.5 : 0) * SWEEP;

  const spring = useSpring(
    { doors: 0, bob: 0, needle: angle(defaultIndex) },
    ({ doors, bob, needle: turn }) => {
      // The doors meet at 1; the rubber edges squash a little past it.
      const open = (1 - Math.min(doors, 1.012)) * 100;
      doorRefs.current.forEach((door, side) => {
        if (door) door.style.transform = `translateX(${(side ? open : -open).toFixed(2)}%)`;
      });
      if (car.current) car.current.style.transform = `translateY(${bob.toFixed(2)}px)`;
      if (needle.current) needle.current.style.transform = `rotate(${turn.toFixed(2)}deg)`;
    },
    { perValue: { doors: { stiffness: 120, damping: 17 }, bob: { stiffness: 520, damping: 15 }, needle: { stiffness: 260, damping: 13 } } },
  );
  React.useEffect(() => {
    const now = trip.current;
    return () => {
      clearTimeout(now.timer);
      now.loop?.stop();
    };
  }, []);

  /** Light from the floors going by, seen through the slits in the doors. */
  const stream = (at: number, speed: number) =>
    lights.current.forEach((el) => {
      if (!el) return;
      el.style.transform = `translateY(${(((at % 1) + 1) % 1) * 50 - 50}%)`;
      el.style.opacity = String(clamp(0.25 + speed));
    });

  const leave = () => {
    const now = trip.current;
    const from = level.current;
    const to = goal.current;
    const time = 0.45 + Math.abs(to - from) * ride;
    setShown(to);
    spring.kick({ bob: to > from ? 130 : -130 });
    let t = 0;
    now.loop = createLoop((dt) => {
      t = Math.min(1, t + dt / time);
      const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
      const before = level.current;
      level.current = lerp(from, to, eased);
      spring.to({ needle: angle(level.current) });
      stream(level.current * 2, Math.abs(level.current - before) * 14);
      if (t < 1) return true;
      level.current = to;
      spring.kick({ bob: to > from ? -170 : 170 });
      // Someone pressed another floor on the way.
      if (goal.current !== to) now.timer = window.setTimeout(leave, 180);
      else
        now.timer = window.setTimeout(() => {
          now.on = false;
          setRiding(false);
          spring.to({ doors: 0 });
        }, 170);
      return false;
    });
    now.loop.start();
  };

  const go = (to: number) => {
    if (to === goal.current) return;
    goal.current = to;
    setIndex(to);
    onChange?.(to);
    if (reduced) {
      level.current = to;
      setShown(to);
      spring.jump({ needle: angle(to), doors: 0 });
      return;
    }
    if (trip.current.on) return;
    trip.current.on = true;
    setRiding(true);
    spring.to({ doors: 1 });
    trip.current.timer = window.setTimeout(leave, 470);
  };

  return (
    <div className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <div className="flex flex-col gap-4 @xl:flex-row @xl:items-stretch">
        <div className="min-w-0 flex-1 rounded-ui p-3 pt-0 shadow-ui" style={metal(90)}>
          {/* The half-round dial over the doors. */}
          <div aria-hidden className="relative mx-auto h-21 w-48 overflow-hidden">
            <div className="absolute inset-x-0 top-3 aspect-square rounded-full border border-border bg-background shadow-[inset_0_3px_10px_rgb(0_0_0/0.22)]">
              {floors.map((floor, i) => (
                <span key={floor.label} className="absolute inset-0 text-center" style={{ rotate: `${angle(i)}deg` }}>
                  <span
                    className={cn("inline-block pt-2 text-xs font-semibold tabular-nums", i === index ? "text-foreground" : "text-muted")}
                    style={{ rotate: `${-angle(i)}deg` }}
                  >
                    {short(i)}
                  </span>
                </span>
              ))}
              <span ref={needle} className="absolute top-7 bottom-1/2 left-1/2 -ml-px w-0.5 origin-bottom" style={{ transform: `rotate(${angle(defaultIndex)}deg)` }}>
                <span className="absolute inset-0 rounded-full bg-accent" />
              </span>
            </div>
            <span className="absolute -bottom-3 left-1/2 size-7 -translate-x-1/2 rounded-full border border-border shadow-md" style={metal(90)} />
          </div>

          <div className={cn("relative h-88 overflow-clip rounded-[calc(var(--radius)*0.5)] bg-black shadow-[inset_0_0_0_1px_rgb(0_0_0/0.3)]", doorwayClassName)}>
            <div ref={car} className="absolute inset-0">
              {floors.map((floor, i) => (
                <div
                  key={floor.label}
                  role="tabpanel"
                  id={`${id}-panel-${i}`}
                  aria-labelledby={`${id}-tab-${i}`}
                  inert={i !== shown || riding}
                  className={cn("absolute inset-0 overflow-auto bg-background", i !== shown && "invisible")}
                >
                  {floor.content}
                </div>
              ))}
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_10px_18px_-8px_rgb(0_0_0/0.45)]" />
            {[0, 1].map((side) => (
              <div
                key={side}
                ref={(el) => {
                  doorRefs.current[side] = el;
                }}
                aria-hidden
                className={cn("absolute inset-y-0 w-[51%] shadow-[0_0_24px_rgb(0_0_0/0.45)]", side ? "-right-[1%]" : "-left-[1%]", !riding && "pointer-events-none")}
                style={{ ...metal(90), transform: `translateX(${side ? 100 : -100}%)` }}
              >
                <span className={cn("absolute inset-y-0 w-1 bg-black/55", side ? "left-0" : "right-0")} />
                <span className="absolute inset-3 rounded-xs shadow-[inset_0_0_0_1px_rgb(0_0_0/0.16),inset_0_1px_0_1px_rgb(255_255_255/0.2)]" />
                <span className={cn("absolute top-[16%] h-[46%] w-[clamp(1.25rem,12%,2.5rem)] overflow-hidden rounded-full bg-black shadow-[inset_0_2px_8px_black,0_1px_0_rgb(255_255_255/0.5)]", side ? "left-[16%]" : "right-[16%]")}>
                  <span
                    ref={(el) => {
                      lights.current[side] = el;
                    }}
                    className="absolute inset-x-0 top-0 h-[200%] opacity-25"
                    style={{ background: "repeating-linear-gradient(180deg, transparent 0 12%, color-mix(in oklab, var(--accent), white 60%) 21% 27%, transparent 37% 50%)" }}
                  />
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          role="tablist"
          aria-label={label}
          className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] content-center gap-1 rounded-ui border border-border bg-surface p-3 shadow-ui @xl:flex @xl:w-46 @xl:flex-col-reverse @xl:justify-center @xl:gap-2"
          onKeyDown={(e) => {
            const to = { ArrowUp: index + 1, ArrowRight: index + 1, ArrowDown: index - 1, ArrowLeft: index - 1, Home: 0, End: count - 1 }[e.key];
            if (to === undefined) return;
            e.preventDefault();
            const next = (to + count) % count;
            go(next);
            tabs.current[next]?.focus();
          }}
        >
          {floors.map((floor, i) => (
            <button
              key={floor.label}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={i === index}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={i === index ? 0 : -1}
              onClick={() => go(i)}
              className="group flex min-w-0 items-center gap-2 rounded-full p-1 pr-2 @xl:gap-3 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full border-3 bg-background text-sm font-semibold tabular-nums transition-[box-shadow,border-color,scale] duration-200 group-active:scale-90 motion-reduce:transition-none",
                  i === index
                    ? "border-accent shadow-[0_0_16px_color-mix(in_oklab,var(--accent),transparent_40%),inset_0_0_9px_color-mix(in_oklab,var(--accent),transparent_60%)]"
                    : "border-border shadow-[0_2px_4px_rgb(0_0_0/0.16),inset_0_-3px_5px_rgb(0_0_0/0.08)] group-hover:border-muted",
                )}
              >
                {short(i)}
              </span>
              <span className={cn("truncate", i !== index && "text-muted group-hover:text-foreground")}>{floor.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
