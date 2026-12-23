"use client";
/**
 * PullCordMenu: a cord hangs from the top of the page. Tug it and a roller blind drops with the
 * full-screen menu on it. Tug again and it snaps back up.
 *
 * Use when: a site has four to seven main pages and wants opening its menu to be the fun part.
 *
 * Usage:
 * ```tsx
 * <PullCordMenu
 *   items={[
 *     { label: "Work", href: "/work", image: "/work.jpg" },
 *     { label: "Studio", href: "/studio", image: "/studio.jpg" },
 *   ]}
 *   footer={<a href="mailto:hi@northwind.co">hi@northwind.co</a>}
 * >
 *   <YourPage />
 * </PullCordMenu>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useReducedMotion } from "@/lib/motion";
import { useSpring } from "@/lib/spring";
import { useMenu } from "@/lib/menu";

export type PullCordMenuItem = {
  label: string;
  href: string;
  /** Pinned to the blind while its link is hovered or focused. */
  image?: string;
  /** Marks the page you are on. */
  current?: boolean;
};

export type PullCordMenuProps = {
  items: PullCordMenuItem[];
  /** The page behind the blind. */
  children?: React.ReactNode;
  /** Under the links, like contact details. */
  footer?: React.ReactNode;
  /** Words on the tag at the end of the cord. */
  openLabel?: string;
  closeLabel?: string;
  /** How far the cord hangs, in pixels. */
  cord?: number;
  /** Fill the nearest box instead of the screen. Give `className` a height. */
  contained?: boolean;
  /** Drops by itself the first time it is on screen. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const KNOTS = 14;
/** How far past its length the cord must be pulled before the blind lets go. */
const PULL = 46;

type Knot = { x: number; y: number; px: number; py: number };

export function PullCordMenu({
  items,
  children,
  footer,
  openLabel = "Menu",
  closeLabel = "Close",
  cord = 120,
  contained = false,
  defaultOpen,
  onOpenChange,
  className,
}: PullCordMenuProps) {
  const { open, change, root, button, panel } = useMenu({ defaultOpen, onOpenChange, contained });
  const id = React.useId();
  const reduced = useReducedMotion();
  const [shown, setShown] = React.useState(0);
  const hem = React.useRef<SVGPathElement>(null);
  const folds = React.useRef<HTMLDivElement>(null);
  const ropes = React.useRef<(SVGPathElement | null)[]>([]);
  const cordBox = React.useRef<HTMLDivElement>(null);
  const rope = React.useRef<{ kick: (x: number, y: number) => void; hold: (at: { x: number; y: number } | null) => void }>({ kick() {}, hold() {} });
  const drag = React.useRef({ on: false, moved: false, x: 0, y: 0 });

  const blind = useSpring(
    { drop: 0 },
    ({ drop }, speed) => {
      const el = panel.current;
      if (!el) return;
      el.style.transform = `translateY(calc(${(drop - 1).toFixed(4)} * (100% + 80px)))`;
      el.style.visibility = drop < 0.002 && !open ? "hidden" : "visible";
      // The middle of the hem trails behind the sides.
      const lag = clamp(speed.drop * 7, -34, 34);
      const [side, middle] = [12 + Math.max(0, lag), 12 + Math.max(0, -lag)];
      hem.current?.setAttribute("d", `M0 0H100V${side}Q50 ${middle * 2 - side} 0 ${side}Z`);
      if (folds.current) folds.current.style.opacity = String(clamp(Math.abs(speed.drop) / 5));
    },
    { stiffness: open ? 58 : 110, damping: open ? 9.5 : 18 },
  );
  React.useEffect(() => blind.to({ drop: open ? 1 : 0 }), [blind, open]);

  // The cord: a chain of knots that fall, swing and keep their distance.
  React.useEffect(() => {
    const gap = cord / (KNOTS - 1);
    const knots: Knot[] = Array.from({ length: KNOTS }, (_, i) => ({ x: 0, y: i * gap, px: 0, py: i * gap }));
    const end = knots[KNOTS - 1];
    let held: { x: number; y: number } | null = null;
    let spare = 0;
    let quiet = 0;

    const draw = () => {
      let d = `M${knots[0].x} ${knots[0].y - 4}`;
      for (let i = 1; i < KNOTS - 1; i++) {
        const [a, b] = [knots[i], knots[i + 1]];
        d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
      }
      d += `L${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
      ropes.current.forEach((path) => path?.setAttribute("d", d));
      const before = knots[KNOTS - 4];
      const lean = Math.atan2(end.x - before.x, Math.max(4, end.y - before.y));
      if (button.current) button.current.style.transform = `translate(calc(${end.x.toFixed(1)}px - 50%), ${(end.y - 6).toFixed(1)}px) rotate(${(-lean).toFixed(3)}rad)`;
    };
    const step = () => {
      for (const k of knots.slice(1)) {
        const [vx, vy] = [(k.x - k.px) * 0.988, (k.y - k.py) * 0.988];
        k.px = k.x;
        k.py = k.y;
        k.x += vx;
        k.y += vy + 0.09;
      }
      const reach = held ? Math.max(1, Math.hypot(held.x, held.y) / cord) : 1;
      for (let pass = 0; pass < 24; pass++) {
        if (held) Object.assign(end, { x: held.x, y: held.y });
        for (let i = 0; i < KNOTS - 1; i++) {
          const [a, b] = [knots[i], knots[i + 1]];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const far = Math.hypot(dx, dy) || 0.001;
          const fix = (far - gap * reach) / far / (i ? 2 : 1);
          if (i) {
            a.x += dx * fix;
            a.y += dy * fix;
          }
          b.x -= dx * fix;
          b.y -= dy * fix;
        }
      }
    };
    const loop = createLoop((dt) => {
      for (spare += dt; spare >= 1 / 180; spare -= 1 / 180) step();
      draw();
      const speed = knots.reduce((most, k) => Math.max(most, Math.hypot(k.x - k.px, k.y - k.py)), 0);
      quiet = speed < 0.012 && !held ? quiet + 1 : 0;
      return quiet < 20;
    });
    draw();
    rope.current = {
      kick(x, y) {
        if (reduced) return;
        knots.forEach((k, i) => {
          k.px -= (x * i) / KNOTS;
          k.py -= (y * i) / KNOTS;
        });
        quiet = 0;
        loop.start();
      },
      hold(at) {
        if (reduced) return;
        held = at;
        quiet = 0;
        loop.start();
      },
    };
    rope.current.kick(1.1, 0);
    return loop.stop;
  }, [cord, reduced, button]);

  const tug = () => {
    rope.current.kick(open ? -0.9 : 0.9, 2.4);
    change(!open);
  };
  const letGo = () => {
    drag.current.on = false;
    rope.current.hold(null);
  };
  const at = contained ? "absolute" : "fixed";
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";
  const pictures = items.some((item) => item.image);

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
          className="pointer-events-auto absolute inset-0 bg-primary text-primary-foreground will-change-transform"
          style={{ transform: "translateY(-120%)", visibility: "hidden" }}
        >
          {/* Spare cloth above, so the bounce never shows the roller. */}
          <div aria-hidden className="absolute inset-x-0 bottom-full h-1/2 bg-primary" />
          <svg aria-hidden viewBox="0 0 100 60" preserveAspectRatio="none" className="absolute inset-x-0 top-full -mt-px h-15 w-full overflow-visible drop-shadow-[0_12px_14px_rgb(0_0_0/0.3)]">
            <path ref={hem} d="M0 0H100V12H0Z" className="fill-primary" />
          </svg>
          <div
            ref={folds}
            aria-hidden
            className="absolute inset-0 opacity-0"
            style={{ background: "repeating-linear-gradient(180deg, rgb(255 255 255 / 0.1) 0 3%, transparent 6% 9%, rgb(0 0 0 / 0.18) 12%, transparent 16% 18%)" }}
          />
          <nav aria-label={openLabel} className="relative flex h-full items-center gap-[6cqi] overflow-y-auto px-[7cqi] pt-8 pb-20">
            <ul className="min-w-0 flex-1">
              {items.map((item, i) => (
                <li key={item.label} className="border-b border-primary-foreground/20">
                  <a
                    href={item.href}
                    aria-current={item.current ? "page" : undefined}
                    onPointerEnter={() => setShown(i)}
                    onFocus={() => setShown(i)}
                    onClick={() => change(false)}
                    className={cn("group flex items-baseline gap-[3cqi] py-[clamp(0.3rem,1cqi,0.7rem)]", focus)}
                  >
                    <span aria-hidden className="w-6 shrink-0 text-xs tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="display text-[clamp(2.5rem,6.4cqi,4.5rem)] transition-transform duration-500 ease-[cubic-bezier(0.2,1.4,0.4,1)] group-hover:translate-x-[0.3em] group-focus-visible:translate-x-[0.3em] motion-reduce:transition-none">
                      {item.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {pictures && (
              <div aria-hidden className="relative mr-[9cqi] hidden aspect-[4/5] w-[27cqi] max-w-sm shrink-0 @3xl:block">
                {items.map(
                  (item, i) =>
                    item.image && (
                      <div
                        key={item.label}
                        className={cn(
                          "absolute inset-0 origin-[50%_-8%] bg-background p-2.5 pb-10 shadow-2xl transition-opacity duration-200",
                          i === shown ? "opacity-100" : "opacity-0",
                          i === shown && open && "motion-safe:animate-[sd-cord-swing_1.5s_ease-out]",
                        )}
                        style={{ rotate: `${i % 2 ? 3 : -4}deg` }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too */}
                        <img src={item.image} alt="" className="size-full object-cover" />
                        <span className="absolute top-1 left-1/2 size-3 -translate-x-1/2 rounded-full bg-accent shadow-md" />
                      </div>
                    ),
                )}
              </div>
            )}
          </nav>
          {footer && <div className="absolute inset-x-[7cqi] bottom-6 text-sm">{footer}</div>}
        </div>

        <div ref={cordBox} className="absolute top-0 right-[max(3.25rem,6cqi)] size-0">
          <svg aria-hidden className="absolute size-1 overflow-visible" fill="none" strokeLinecap="round">
            <path ref={(el) => {
              ropes.current[0] = el;
            }} d={`M0 -4V${cord}`} className="stroke-accent" strokeWidth="5" />
            <path ref={(el) => {
              ropes.current[1] = el;
            }} d={`M0 -4V${cord}`} stroke="rgb(0 0 0 / 0.28)" strokeWidth="5" strokeDasharray="1.5 5" strokeLinecap="butt" />
          </svg>
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onPointerEnter={() => !drag.current.on && rope.current.kick(0.5, 0)}
            onPointerDown={(e) => {
              drag.current = { on: !reduced, moved: false, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const now = drag.current;
              if (!now.on || (!now.moved && Math.hypot(e.clientX - now.x, e.clientY - now.y) < 5)) return;
              now.moved = true;
              const box = cordBox.current!.getBoundingClientRect();
              const [x, y] = [e.clientX - box.left, Math.max(20, e.clientY - box.top - 24)];
              const far = Math.hypot(x, y);
              const over = far - cord;
              // Past its length it only gives a little, like elastic.
              const reach = over > 0 ? (cord + 54 * (1 - Math.exp(-over / 60))) / far : 1;
              rope.current.hold({ x: x * reach, y: y * reach });
              if (over < PULL) return;
              letGo();
              change(!open);
            }}
            onPointerUp={letGo}
            onPointerCancel={letGo}
            onClick={(e) => {
              // A drag also ends in a click. Keyboard clicks have no detail.
              if (e.detail && drag.current.moved) return;
              tug();
            }}
            style={{ transform: `translate(-50%, ${cord - 6}px)` }}
            className="pointer-events-auto absolute top-0 left-0 grid min-h-13 min-w-18 origin-top cursor-grab touch-none place-items-end justify-center rounded-t-[1.6rem] rounded-b-xl bg-accent px-3.5 pt-5 pb-2 text-sm font-semibold whitespace-nowrap text-accent-foreground shadow-[0_8px_18px_rgb(0_0_0/0.3),inset_0_1px_0_rgb(255_255_255/0.35)] select-none before:absolute before:top-2 before:left-1/2 before:size-2.5 before:-translate-x-1/2 before:rounded-full before:bg-black/45 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent active:cursor-grabbing"
          >
            {open ? closeLabel : openLabel}
          </button>
        </div>
      </div>
      <style href="sd-pull-cord-menu" precedence="default">{`
        @keyframes sd-cord-swing {
          0% { transform: translateY(-14px) rotate(13deg); }
          22% { transform: rotate(-8deg); }
          45% { transform: rotate(4.5deg); }
          68% { transform: rotate(-2deg); }
          86% { transform: rotate(0.8deg); }
          100% { transform: rotate(0deg); }
        }
      `}</style>
    </div>
  );
}
