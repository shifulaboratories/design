"use client";
/**
 * DrumMenu: a full-screen menu on a heavy drum. Scroll, drag or use the arrow keys to spin it, and
 * a block of pictures rolls in step beside the words.
 *
 * Use when: each main page has a strong picture and the menu should feel like browsing, not reading a list.
 *
 * Usage:
 * ```tsx
 * <DrumMenu
 *   items={[
 *     { label: "Iceland", href: "/iceland", image: "/iceland.jpg", note: "Nine days" },
 *     { label: "Oman", href: "/oman", image: "/oman.jpg", note: "Seven days" },
 *   ]}
 * >
 *   <YourPage />
 * </DrumMenu>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";
import { useMenu } from "@/lib/menu";

export type DrumMenuItem = {
  label: string;
  href: string;
  image: string;
  /** A few words under the picture. */
  note?: string;
  /** Marks the page you are on. The drum stops there when it opens. */
  current?: boolean;
};

export type DrumMenuProps = {
  /** Three or more. */
  items: DrumMenuItem[];
  /** The page behind the menu. */
  children?: React.ReactNode;
  openLabel?: string;
  closeLabel?: string;
  /** Fill the nearest box instead of the screen. Give `className` a height. */
  contained?: boolean;
  /** Opens by itself the first time it is on screen. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

/** Degrees between two words, and the drum's radius in ems so they sit one line apart. */
const STEP = 21;
const LINE = 1.22;
const RADIUS = LINE / ((STEP * Math.PI) / 180);
const mod = (n: number, size: number) => ((n % size) + size) % size;

export function DrumMenu({ items, children, openLabel = "Menu", closeLabel = "Close", contained = false, defaultOpen, onOpenChange, className }: DrumMenuProps) {
  const { open, change, root, button, panel } = useMenu({ defaultOpen, onOpenChange, contained });
  const id = React.useId();
  const start = Math.max(0, items.findIndex((item) => item.current));
  const copies = Math.ceil(9 / items.length);
  const total = items.length * copies;
  const words = React.useRef<(HTMLLIElement | null)[]>([]);
  const sides = React.useRef<(HTMLDivElement | null)[]>([]);
  const drum = React.useRef<HTMLDivElement>(null);
  const goal = React.useRef(start);
  const [front, setFront] = React.useState(start);
  const drag = React.useRef<{ y: number; from: number; at: number; speed: number; moved: boolean } | null>(null);
  const dragged = React.useRef(false);

  const spring = useSpring(
    { turn: start },
    ({ turn }) => {
      words.current.forEach((el, i) => {
        if (!el) return;
        // Signed distance from the front, the short way round.
        const away = mod(i - turn + total / 2, total) - total / 2;
        const seen = Math.abs(away) * STEP < 88;
        // Round the back, but still there, so Tab can reach it and bring it to the front.
        el.style.opacity = seen ? "1" : "0";
        el.style.pointerEvents = seen ? "" : "none";
        if (!seen) return;
        const tilt = (away * STEP * Math.PI) / 180;
        const lead = Math.max(0, 1 - Math.abs(away));
        el.style.transform = `translate3d(${(lead * 0.42).toFixed(3)}em, ${(Math.sin(tilt) * RADIUS).toFixed(3)}em, ${((Math.cos(tilt) - 1) * RADIUS).toFixed(3)}em) rotateX(${(-away * STEP).toFixed(2)}deg)`;
        el.style.setProperty("--lead", lead.toFixed(3));
      });
      sides.current.forEach((el, i) => {
        if (!el) return;
        const count = items.length;
        const away = mod(i - turn + count / 2, count) - count / 2;
        const seen = Math.abs(away) < 1;
        el.style.visibility = seen ? "visible" : "hidden";
        if (!seen) return;
        el.style.transform = `translateZ(${(-50 - Math.sin(Math.abs(away) * Math.PI) * 45).toFixed(2)}cqh) rotateX(${(-away * 90).toFixed(2)}deg) translateZ(50cqh)`;
        el.style.setProperty("--dim", (Math.abs(away) * 0.75).toFixed(3));
      });
      setFront(mod(Math.round(turn), items.length));
    },
    { stiffness: 120, damping: 17 },
  );

  const spin = React.useCallback(
    (to: number) => {
      goal.current = to;
      spring.to({ turn: to });
    },
    [spring],
  );

  // It spins up as it opens and lands on the current page.
  React.useEffect(() => {
    if (!open) return;
    const settle = Math.round(goal.current);
    spring.jump({ turn: settle - 7 });
    const timer = setTimeout(() => spin(settle), 220);
    return () => clearTimeout(timer);
  }, [open, spring, spin]);

  React.useEffect(() => {
    const el = panel.current;
    if (!el || !open) return;
    let rest = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const pixels = e.deltaMode ? e.deltaY * 30 : e.deltaY;
      spin(goal.current + clamp(pixels / 130, -1.2, 1.2));
      clearTimeout(rest);
      rest = window.setTimeout(() => spin(Math.round(goal.current)), 130);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", wheel);
      clearTimeout(rest);
    };
  }, [open, panel, spin]);

  /** Turns to a word the short way round. */
  const bring = (i: number) => spin(goal.current + mod(i - goal.current + total / 2, total) - total / 2);
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = mod(Math.round(goal.current) + by, items.length);
    words.current[next]?.querySelector("a")?.focus({ preventScroll: true });
    spin(Math.round(goal.current) + by);
  };
  const at = contained ? "absolute" : "fixed";

  return (
    <div ref={root} className={cn("relative w-full text-foreground", contained && "overflow-clip", className)}>
      <div inert={open} className={cn(contained && "h-full")}>
        {children}
      </div>
      <div className={cn("@container-[size] pointer-events-none inset-0 z-50 overflow-clip", at)}>
        <div
          ref={panel}
          id={id}
          inert={!open}
          onKeyDown={keys}
          onPointerDown={(e) => {
            dragged.current = false;
            if (e.button === 0) drag.current = { y: e.clientY, from: goal.current, at: e.timeStamp, speed: 0, moved: false };
          }}
          onPointerMove={(e) => {
            const now = drag.current;
            if (!now) return;
            const line = (words.current[0]?.offsetHeight ?? 80) * 0.9;
            if (!now.moved && Math.abs(e.clientY - now.y) < 6) return;
            if (!now.moved) e.currentTarget.setPointerCapture(e.pointerId);
            now.moved = dragged.current = true;
            const to = now.from - (e.clientY - now.y) / line;
            now.speed = (to - goal.current) / Math.max(0.008, (e.timeStamp - now.at) / 1000);
            now.at = e.timeStamp;
            spin(to);
          }}
          onPointerUp={(e) => {
            const now = drag.current;
            drag.current = null;
            if (now?.moved) spin(Math.round(goal.current + (e.timeStamp - now.at < 80 ? clamp(now.speed * 0.22, -4, 4) : 0)));
          }}
          onPointerCancel={() => {
            drag.current = null;
            spin(Math.round(goal.current));
          }}
          className={cn(
            "pointer-events-auto absolute inset-0 touch-none bg-background transition-[clip-path,visibility] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] select-none motion-reduce:transition-none",
            open ? "visible" : "invisible",
          )}
          style={{ clipPath: `circle(${open ? 150 : 0}% at calc(100% - 4.5rem) 2.75rem)` }}
        >
          <nav aria-label={openLabel} className="flex h-full flex-col-reverse @3xl:flex-row">
            <div
              ref={drum}
              className="relative min-h-0 min-w-0 flex-1 overflow-clip text-[clamp(2.9rem,min(11cqi,15.5cqh),8rem)] [mask-image:linear-gradient(transparent,black_30%,black_70%,transparent)] perspective-[9em] perspective-origin-[18%_50%]"
            >
              <ul className="absolute top-1/2 left-[7cqi] transform-3d">
                {Array.from({ length: total }, (_, i) => {
                  const item = items[i % items.length];
                  const real = i < items.length;
                  return (
                    <li
                      key={i}
                      ref={(el) => {
                        words.current[i] = el;
                      }}
                      aria-hidden={!real}
                      className="absolute -mt-[0.61em] h-[1.22em] origin-center"
                    >
                      <a
                        href={item.href}
                        draggable={false}
                        tabIndex={real ? undefined : -1}
                        aria-current={real && item.current ? "page" : undefined}
                        onFocus={() => real && bring(i)}
                        onClick={(e) => {
                          // Dragging ends in a click too, and a word off to the side comes round first.
                          if (dragged.current) return e.preventDefault();
                          if (e.detail && mod(Math.round(goal.current), total) !== i) {
                            e.preventDefault();
                            bring(i);
                          } else change(false);
                        }}
                        className="display relative flex h-full items-center leading-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                      >
                        <span
                          aria-hidden
                          className="absolute right-full mr-[0.18em] size-[0.26em] rounded-full bg-accent"
                          style={{ scale: "var(--lead, 0)" }}
                        />
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="relative h-[34%] shrink-0 px-[7cqi] pt-20 @3xl:h-auto @3xl:w-[44cqi] @3xl:py-[clamp(4.5rem,12cqh,8rem)] @3xl:pr-[7cqi] @3xl:pl-0">
              <div aria-hidden className="@container-[size] relative size-full perspective-[1400px]">
                {items.map((item, i) => (
                  <div
                    key={item.label}
                    ref={(el) => {
                      sides.current[i] = el;
                    }}
                    className="absolute inset-0 overflow-hidden bg-surface-2 backface-hidden after:absolute after:inset-0 after:bg-black after:opacity-(--dim)"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too */}
                    <img src={item.image} alt="" draggable={false} className="size-full object-cover" />
                  </div>
                ))}
              </div>
              <p className="absolute right-[7cqi] bottom-0 hidden h-[clamp(4.5rem,12cqh,8rem)] items-center gap-3 text-sm @3xl:flex">
                <span className="tabular-nums">
                  {front + 1} / {items.length}
                </span>
                {items[front].note && <span className="text-muted">{items[front].note}</span>}
              </p>
            </div>
          </nav>
        </div>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => change(!open)}
          className="group pointer-events-auto absolute top-5 right-5 flex h-12 items-center gap-3 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground shadow-ui focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {open ? closeLabel : openLabel}
          <span aria-hidden className="relative h-2.5 w-4 [&>span]:absolute [&>span]:inset-x-0 [&>span]:h-0.5 [&>span]:rounded-full [&>span]:bg-current [&>span]:transition-[top,rotate] [&>span]:duration-300 motion-reduce:[&>span]:transition-none">
            <span className={open ? "top-1 rotate-45" : "top-0.5"} />
            <span className={open ? "top-1 -rotate-45" : "top-2 group-hover:top-1.5"} />
          </span>
        </button>
      </div>
    </div>
  );
}
