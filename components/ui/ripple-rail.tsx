"use client";
/**
 * RippleRail: a ruler of ticks beside a long page, one stretch per section. The ticks swell around the
 * cursor with the section's name, and dragging along them scrubs through the page.
 *
 * Use when: a long article, guide or landing page needs a quick way to see where you are and jump around.
 *
 * Usage:
 * ```tsx
 * <RippleRail
 *   label="On this page"
 *   sections={[
 *     { id: "intro", label: "Introduction" },
 *     { id: "setup", label: "Setting up", note: "4 min" },
 *   ]}
 *   className="fixed top-1/2 right-4 -translate-y-1/2"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, damp, useReducedMotion } from "@/lib/motion";

export type RippleRailSection = {
  /** Id of the element it jumps to. */
  id: string;
  label: string;
  /** A few words after the name, like a reading time. */
  note?: string;
};

export type RippleRailProps = {
  /** In page order, two to twelve. */
  sections: RippleRailSection[];
  /** Names the rail for screen readers. */
  label: string;
  /** The box that scrolls. Leave it out when the whole page scrolls. */
  scroller?: React.RefObject<HTMLElement | null>;
  /** Which edge the ticks grow from. */
  side?: "left" | "right";
  /** Ticks per section, counting the long one. */
  ticks?: number;
  /** Pixels between ticks. */
  gap?: number;
  className?: string;
};

/** How far the swell reaches, in pixels along the rail, and the length of a tick at rest and at its peak. */
const REACH = 58;
const SHORT = 14;
const LONG = 26;
const PEAK = 84;

export function RippleRail({ sections, label, scroller, side = "right", ticks = 6, gap = 11, className }: RippleRailProps) {
  const reduced = useReducedMotion();
  const count = sections.length;
  const total = count * ticks;
  const height = total * gap;
  const rail = React.useRef<HTMLElement>(null);
  const bars = React.useRef<(HTMLSpanElement | null)[]>([]);
  const names = React.useRef<HTMLDivElement>(null);
  const marker = React.useRef<HTMLSpanElement>(null);
  const [here, setHere] = React.useState(0);
  const [named, setNamed] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const ids = sections.map((s) => s.id).join("\n");
  const motion = React.useRef({ point: null as number | null, y: 0, swell: 0.45, read: 0 });
  const act = React.useRef<{ wake: () => void; scrollTo: (share: number, smooth: boolean) => void }>({ wake() {}, scrollTo() {} });
  const press = React.useRef<{ y: number; moved: boolean } | null>(null);
  const skip = React.useRef(false);

  React.useEffect(() => {
    const state = motion.current;
    const list = ids.split("\n");
    const box = scroller?.current ?? null;
    const view = () => (box ? box.clientHeight : window.innerHeight);
    const top = () => (box ? box.scrollTop : window.scrollY);
    const most = () => (box ? box.scrollHeight : document.documentElement.scrollHeight) - view();
    /** Scroll position at which each section starts, and the end of the page. */
    const starts = () => {
      const origin = box ? box.getBoundingClientRect().top : 0;
      const end = Math.max(1, most());
      const at = list.map((id) => {
        const el = document.getElementById(id);
        return el ? clamp(el.getBoundingClientRect().top - origin + top(), 0, end) : 0;
      });
      at[0] = 0;
      return [...at, end];
    };
    // Every section gets the same stretch of rail, however long it is.
    const toRail = (scroll: number) => {
      const at = starts();
      let i = at.findLastIndex((s, k) => k < list.length && s <= scroll + 1);
      i = Math.max(0, i);
      return ((i + clamp((scroll - at[i]) / Math.max(1, at[i + 1] - at[i]))) / list.length) * height;
    };
    const scrollTo = (share: number, smooth: boolean) => {
      const at = starts();
      const spot = clamp(share, 0, 0.9999) * list.length;
      const i = Math.floor(spot);
      (box ?? window).scrollTo({ top: at[i] + (at[i + 1] - at[i]) * (spot - i), behavior: smooth ? "smooth" : "instant" });
    };
    const section = (y: number) => clamp(Math.floor(y / (ticks * gap)), 0, list.length - 1);

    const loop = createLoop((dt) => {
      const goal = state.point ?? state.read;
      const lift = state.point === null ? 0.45 : 1;
      const ease = reduced ? Infinity : 16;
      state.y = damp(state.y, goal, ease, dt);
      state.swell = damp(state.swell, lift, reduced ? Infinity : 11, dt);
      const still = Math.abs(state.y - goal) < 0.1 && Math.abs(state.swell - lift) < 0.004;
      if (still) Object.assign(state, { y: goal, swell: lift });
      bars.current.forEach((bar, i) => {
        if (!bar) return;
        const away = ((i + 0.5) * gap - state.y) / REACH;
        const bulge = Math.exp(-away * away * 1.6) * state.swell;
        const rest = i % ticks ? SHORT : LONG;
        bar.style.transform = `scaleX(${((rest + (PEAK - rest) * bulge) / PEAK).toFixed(4)})`;
        bar.style.opacity = (0.35 + 0.65 * Math.max(bulge, i % ticks ? 0 : 0.4)).toFixed(3);
      });
      if (names.current) names.current.style.transform = `translateY(${state.y.toFixed(1)}px)`;
      if (marker.current) marker.current.style.transform = `translateY(${state.read.toFixed(1)}px)`;
      setNamed(section(state.y));
      return !still;
    });
    const scrolled = () => {
      state.read = toRail(top());
      setHere(section(state.read));
      loop.start();
    };
    act.current = { wake: loop.start, scrollTo };
    scrolled();
    state.y = state.read;
    const target: HTMLElement | Window = box ?? window;
    target.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", scrolled);
    return () => {
      target.removeEventListener("scroll", scrolled);
      window.removeEventListener("resize", scrolled);
      loop.stop();
    };
  }, [ids, scroller, height, ticks, gap, reduced]);

  const point = (y: number | null) => {
    motion.current.point = y;
    setBusy(y !== null);
    act.current.wake();
  };
  const local = (e: React.PointerEvent) => clamp(e.clientY - rail.current!.getBoundingClientRect().top, 0, height);
  const right = side === "right";

  return (
    <nav
      ref={rail}
      aria-label={label}
      style={{ height, width: PEAK + 12 }}
      className={cn("relative touch-none text-foreground select-none", className)}
      onPointerDown={(e) => {
        skip.current = false;
        if (e.button !== 0) return;
        press.current = { y: e.clientY, moved: false };
        point(local(e));
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || press.current) point(local(e));
        const now = press.current;
        if (!now || (!now.moved && Math.abs(e.clientY - now.y) < 4)) return;
        if (!now.moved) e.currentTarget.setPointerCapture(e.pointerId);
        now.moved = skip.current = true;
        act.current.scrollTo(local(e) / height, false);
      }}
      onPointerUp={(e) => {
        press.current = null;
        if (e.pointerType !== "mouse") point(null);
      }}
      onPointerCancel={() => {
        press.current = null;
        point(null);
      }}
      onPointerLeave={() => !press.current && point(null)}
    >
      <div aria-hidden className={cn("pointer-events-none absolute inset-y-0", right ? "right-0" : "left-0")} style={{ width: PEAK }}>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            ref={(el) => {
              bars.current[i] = el;
            }}
            className={cn(
              "absolute inset-x-0 h-0.5 rounded-full transition-[background-color] duration-200",
              right ? "origin-right" : "origin-left",
              Math.floor(i / ticks) === here ? "bg-accent" : "bg-foreground",
            )}
            style={{ top: (i + 0.5) * gap - 1, transform: `scaleX(${(i % ticks ? SHORT : LONG) / PEAK})` }}
          />
        ))}
        <span ref={marker} className={cn("absolute -top-1 size-2 rounded-full bg-accent", right ? "-right-1" : "-left-1")} />
      </div>

      <div ref={names} aria-hidden className={cn("pointer-events-none absolute top-0 h-0 w-max", right ? "right-[calc(100%+0.25rem)]" : "left-[calc(100%+0.25rem)]")}>
        <div
          className={cn(
            "flex -translate-y-1/2 items-baseline gap-2 rounded-control border border-border bg-background px-3.5 py-2 text-sm font-medium whitespace-nowrap shadow-ui transition-[opacity,scale] duration-200 motion-reduce:transition-none",
            right ? "origin-right" : "origin-left",
            busy ? "scale-100 opacity-100" : "scale-75 opacity-0",
          )}
        >
          {sections[named]?.label}
          {sections[named]?.note && <span className="font-normal text-muted">{sections[named].note}</span>}
        </div>
      </div>

      <ol className="absolute inset-0">
        {sections.map((s, i) => (
          <li key={s.id} style={{ height: ticks * gap }}>
            <a
              href={`#${s.id}`}
              draggable={false}
              aria-current={i === here ? "location" : undefined}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && point((i + 0.08) * ticks * gap)}
              onBlur={() => point(null)}
              onClick={(e) => {
                e.preventDefault();
                if (!skip.current) act.current.scrollTo(i / count, !reduced);
              }}
              className="block size-full rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="sr-only">{s.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
