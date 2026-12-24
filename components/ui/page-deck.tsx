"use client";
/**
 * PageDeck: a page switcher like the one on a phone. Drag the handle up, or press it, and the page
 * lifts away into a deck of live cards. Flick through and drop into another.
 *
 * Use when: an app or prototype has several full screens open and people jump between them by sight.
 *
 * Usage:
 * ```tsx
 * <PageDeck
 *   className="h-dvh"
 *   pages={[
 *     { label: "Calendar", icon: <CalendarDays />, content: <Calendar /> },
 *     { label: "Mail", icon: <Mail />, content: <Mailbox /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type PageDeckPage = {
  /** Shown over its card. Must be unique. */
  label: string;
  icon?: React.ReactNode;
  /** A whole page. It keeps running and keeps its state while other pages are in front. */
  content: React.ReactNode;
};

export type PageDeckProps = {
  pages: PageDeckPage[];
  defaultIndex?: number;
  onChange?: (index: number) => void;
  /** Lifts into the deck by itself the first time it is on screen. */
  defaultOpen?: boolean;
  /** Words on the handle. */
  openLabel?: string;
  closeLabel?: string;
  /** The pages fill this box, so give it a height. */
  className?: string;
};

const CARD = 0.62;

export function PageDeck({ pages, defaultIndex = 0, onChange, defaultOpen, openLabel = "All pages", closeLabel = "Back", className }: PageDeckProps) {
  const id = React.useId();
  const count = pages.length;
  const root = React.useRef<HTMLDivElement>(null);
  const cards = React.useRef<(HTMLDivElement | null)[]>([]);
  const picks = React.useRef<(HTMLButtonElement | null)[]>([]);
  const handle = React.useRef<HTMLButtonElement>(null);
  const [index, setIndex] = React.useState(defaultIndex);
  const [open, setOpen] = React.useState(false);
  const goal = React.useRef(defaultIndex);
  const drag = React.useRef<{ x: number; from: number; at: number; speed: number; moved: boolean } | null>(null);
  const lift = React.useRef<{ y: number; moved: boolean } | null>(null);
  const skipClick = React.useRef(false);

  const spring = useSpring(
    { at: defaultIndex, zoom: 0 },
    ({ at, zoom }, speed) => {
      const el = root.current;
      if (!el) return;
      const w = el.clientWidth;
      el.style.setProperty("--zoom", clamp(zoom).toFixed(3));
      cards.current.forEach((card, i) => {
        if (!card) return;
        const away = i - at;
        const shown = Math.abs(away) < 0.98 || (zoom > 0.01 && away < 3 && away > -5);
        card.style.visibility = shown ? "visible" : "hidden";
        if (!shown) return;
        // Pages to the left pile up and sink back. Pages to the right wait in line.
        const step = Math.min(w * 0.5, 540);
        const deckX = away > 0 ? away * step : -step * 0.62 * (1 - Math.exp(away * 0.62));
        const size = CARD * (away < 0 ? 1 - 0.16 * (1 - Math.exp(away * 0.5)) : 1);
        const turn = clamp(-away * 9 - speed.at * 1.6, -26, 26) * zoom;
        const x = lerp(away * w * 1.04, deckX, zoom);
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${(zoom * 6).toFixed(1)}px, 0) scale(${lerp(1, size, zoom).toFixed(4)}) rotateY(${turn.toFixed(2)}deg)`;
        card.style.setProperty("--name", (clamp(away + (w > 700 ? 2 : 1)) * clamp(zoom)).toFixed(3));
        card.style.setProperty("--shade", (clamp(-away * 0.17, 0, 0.5) * clamp(zoom)).toFixed(3));
      });
    },
    { perValue: { at: { stiffness: 170, damping: 23 }, zoom: { stiffness: 210, damping: 21 } } },
  );

  const slide = (to: number) => {
    goal.current = clamp(to, -0.35, count - 0.65);
    spring.to({ at: goal.current });
  };
  const show = (next: boolean, focus = true) => {
    setOpen(next);
    spring.to({ zoom: next ? 1 : 0, at: next ? goal.current : index });
    if (!next) goal.current = index;
    if (focus) requestAnimationFrame(() => (next ? picks.current[index] : handle.current)?.focus({ preventScroll: true }));
  };
  const pick = (i: number) => {
    goal.current = i;
    if (i !== index) onChange?.(i);
    setIndex(i);
    setOpen(false);
    spring.to({ zoom: 0, at: i });
    requestAnimationFrame(() => handle.current?.focus({ preventScroll: true }));
  };

  React.useEffect(() => {
    if (!defaultOpen || !root.current) return;
    let timer = 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      observer.disconnect();
      timer = window.setTimeout(() => {
        setOpen(true);
        spring.to({ zoom: 1 });
      }, 450);
    });
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [defaultOpen, spring]);

  // Sideways scrolling flicks through the deck. Up and down still scrolls the page.
  React.useEffect(() => {
    const el = root.current;
    if (!el || !open) return;
    let rest = 0;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      goal.current = clamp(goal.current + e.deltaX / 320, 0, count - 1);
      spring.to({ at: goal.current });
      clearTimeout(rest);
      rest = window.setTimeout(() => {
        goal.current = Math.round(goal.current);
        spring.to({ at: goal.current });
      }, 140);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", wheel);
      clearTimeout(rest);
    };
  }, [open, count, spring]);

  const settle = (e: React.PointerEvent) => {
    const now = drag.current;
    drag.current = null;
    if (now?.moved) slide(clamp(Math.round(goal.current + (e.timeStamp - now.at < 80 ? clamp(now.speed * 0.16, -2, 2) : 0)), 0, count - 1));
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={openLabel}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === "Escape") show(false);
        const here = picks.current.indexOf(document.activeElement as HTMLButtonElement);
        const to = { ArrowRight: here + 1, ArrowLeft: here - 1, Home: 0, End: count - 1 }[e.key];
        if (here < 0 || to === undefined) return;
        e.preventDefault();
        picks.current[clamp(to, 0, count - 1)]?.focus({ preventScroll: true });
      }}
      onPointerDown={(e) => {
        skipClick.current = false;
        if (open && e.button === 0 && !handle.current?.contains(e.target as Node)) drag.current = { x: e.clientX, from: goal.current, at: e.timeStamp, speed: 0, moved: false };
      }}
      onPointerMove={(e) => {
        const now = drag.current;
        if (!now) return;
        if (!now.moved && Math.abs(e.clientX - now.x) < 6) return;
        if (!now.moved) e.currentTarget.setPointerCapture(e.pointerId);
        now.moved = skipClick.current = true;
        const to = now.from - (e.clientX - now.x) / Math.min(root.current!.clientWidth * 0.4, 360);
        now.speed = (to - goal.current) / Math.max(0.008, (e.timeStamp - now.at) / 1000);
        now.at = e.timeStamp;
        slide(to);
      }}
      onPointerUp={settle}
      onPointerCancel={settle}
      className={cn(
        "relative h-[600px] w-full overflow-clip bg-[color-mix(in_oklab,var(--surface-2),var(--foreground)_10%)] text-foreground perspective-[1500px]",
        open && "touch-pan-y cursor-grab select-none active:cursor-grabbing",
        className,
      )}
    >
      {pages.map((page, i) => (
        <div
          key={page.label}
          ref={(el) => {
            cards.current[i] = el;
          }}
          className="absolute inset-0"
          style={{ zIndex: i, visibility: i === defaultIndex ? "visible" : "hidden" }}
        >
          <div
            inert={open || i !== index}
            className="absolute inset-0 overflow-clip bg-background shadow-[0_30px_70px_-10px_rgb(0_0_0/0.4)] after:pointer-events-none after:absolute after:inset-0 after:z-50 after:bg-black after:opacity-(--shade)"
            style={{ borderRadius: "calc(var(--zoom, 0) * 2rem)" }}
          >
            {page.content}
          </div>
          <button
            ref={(el) => {
              picks.current[i] = el;
            }}
            type="button"
            tabIndex={open ? 0 : -1}
            aria-hidden={!open}
            aria-current={i === index ? "page" : undefined}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && slide(i)}
            onClick={() => {
              if (!skipClick.current) pick(i);
            }}
            style={{ opacity: "var(--zoom, 0)" }}
            className={cn(
              "group absolute inset-0 rounded-[2rem] focus-visible:outline-4 focus-visible:outline-offset-6 focus-visible:outline-accent",
              open ? "cursor-[inherit]" : "pointer-events-none invisible",
            )}
          >
            {/* Drawn larger, because the whole card is scaled down. */}
            <span
              style={{ opacity: "var(--name, 0)" }}
              className="absolute bottom-full left-6 flex max-w-[80%] items-center gap-3 pb-4 text-[1.5rem] leading-tight font-medium [&_svg]:size-7 [&_svg]:shrink-0">
              {page.icon}
              <span className="truncate">{page.label}</span>
            </span>
          </button>
        </div>
      ))}

      <button
        ref={handle}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(e) => {
          if (open) return;
          lift.current = { y: e.clientY, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const now = lift.current;
          if (!now) return;
          const up = now.y - e.clientY;
          if (!now.moved && Math.abs(up) < 6) return;
          now.moved = true;
          spring.to({ zoom: clamp(up / (root.current!.clientHeight * 0.4), 0, 1.15) });
        }}
        onPointerUp={(e) => {
          const now = lift.current;
          lift.current = null;
          skipClick.current = !!now?.moved;
          if (now?.moved) show(now.y - e.clientY > root.current!.clientHeight * 0.12, false);
        }}
        onPointerCancel={() => {
          if (lift.current?.moved) show(false, false);
          lift.current = null;
        }}
        onClick={() => {
          if (skipClick.current) skipClick.current = false;
          else show(!open);
        }}
        className="absolute bottom-4 left-1/2 z-100 flex h-11 -translate-x-1/2 touch-none items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium whitespace-nowrap text-primary-foreground shadow-[0_8px_24px_rgb(0_0_0/0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <LayoutGrid aria-hidden className="size-4" />
        {open ? closeLabel : openLabel}
      </button>
      <span id={id} className="sr-only" role="status">
        {open ? `${count} pages` : ""}
      </span>
    </div>
  );
}
