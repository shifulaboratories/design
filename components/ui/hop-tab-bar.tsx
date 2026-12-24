"use client";
/**
 * HopTabBar: a tab bar made of rubber. A ball carries the current icon. Pick another tab and it hops
 * there, sinks into the bar and sends a ripple along it.
 *
 * Use when: a phone app or mobile site has three to six main tabs along the bottom.
 *
 * Usage:
 * ```tsx
 * <HopTabBar
 *   label="Main"
 *   items={[
 *     { label: "Home", icon: <House />, href: "/" },
 *     { label: "Search", icon: <Search />, href: "/search" },
 *     { label: "You", icon: <User />, href: "/you", badge: 2 },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, lerp, useReducedMotion } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type HopTabBarItem = {
  /** Shown under the icon. Must be unique. */
  label: string;
  icon: React.ReactNode;
  /** Makes it a link. Without it, the tab is a button. */
  href?: string;
  /** A count on the icon. */
  badge?: number;
};

export type HopTabBarProps = {
  /** Names the bar for screen readers. */
  label: string;
  /** Three to six. */
  items: HopTabBarItem[];
  defaultIndex?: number;
  onChange?: (index: number) => void;
  /** How high the ball hops, in pixels. */
  hop?: number;
  className?: string;
};

const MAX = 6;
const slots = Array.from({ length: MAX }, (_, i) => `dip${i}`);
const BALL = 54;
/** Height of the bar, how deep the ball sinks, and room above for the ripple. */
const BAR = 78;
const SINK = 31;
const EDGE = 26;
const PAD = 14;

export function HopTabBar({ label, items, defaultIndex = 0, onChange, hop = 74, className }: HopTabBarProps) {
  const shown = items.slice(0, MAX);
  const count = shown.length;
  const reduced = useReducedMotion();
  const root = React.useRef<HTMLElement>(null);
  const skin = React.useRef<SVGPathElement>(null);
  const shine = React.useRef<SVGPathElement>(null);
  const ball = React.useRef<HTMLSpanElement>(null);
  const spin = React.useRef<HTMLSpanElement>(null);
  const tabs = React.useRef<(HTMLElement | null)[]>([]);
  const [index, setIndex] = React.useState(defaultIndex);
  const [carried, setCarried] = React.useState(defaultIndex);
  const width = React.useRef(0);
  const [flight] = React.useState(() => ({ from: defaultIndex, to: defaultIndex, t: 1, x: defaultIndex, face: 0 }));
  const loop = React.useRef<ReturnType<typeof createLoop> | null>(null);

  const spring = useSpring(
    Object.fromEntries([...slots.map((k, i) => [k, i === defaultIndex ? 1 : 0]), ["squash", 0]]) as Record<string, number>,
    (now) => {
      const w = width.current;
      if (!w || !skin.current || !ball.current) return;
      const tab = (w - 2 * PAD) / count;
      const middle = (i: number) => PAD + (i + 0.5) * tab;
      const reach = Math.min(BALL * 0.96, tab * 0.92);
      const top = (x: number) => {
        let y = 0;
        for (let i = 0; i < count; i++) {
          const u = (x - middle(i)) / reach;
          if (Math.abs(u) < 1) y += now[slots[i]] * SINK * (0.5 + 0.5 * Math.cos(Math.PI * u)) ** 0.85;
        }
        // The corners are stiff.
        return y * clamp(Math.min(x - EDGE * 0.6, w - EDGE * 0.6 - x) / 16);
      };
      let line = `M0 ${EDGE}Q0 0 ${EDGE} ${top(EDGE).toFixed(2)}`;
      for (let x = EDGE + 3; x < w - EDGE; x += 3) line += `L${x} ${top(x).toFixed(2)}`;
      line += `L${w - EDGE} ${top(w - EDGE).toFixed(2)}Q${w} 0 ${w} ${EDGE}`;
      shine.current?.setAttribute("d", line);
      skin.current.setAttribute("d", `${line}V${BAR - EDGE}Q${w} ${BAR} ${w - EDGE} ${BAR}H${EDGE}Q0 ${BAR} 0 ${BAR - EDGE}Z`);

      const t = flight.t;
      const x = middle(flight.x);
      const air = 4 * t * (1 - t) * hop * clamp(0.75 + Math.abs(flight.to - flight.from) * 0.12, 0, 1.15);
      const floor = t < 1 ? 0 : now[slots[flight.to]] * SINK;
      const flat = clamp(now.squash, -0.35, 0.35);
      ball.current.style.transform = `translate(${(x - BALL / 2).toFixed(2)}px, ${(floor - BALL - 5 - air + (BALL * flat) / 2).toFixed(2)}px) scale(${(1 + flat * 0.8).toFixed(3)}, ${(1 - flat).toFixed(3)})`;
    },
    { stiffness: 330, damping: 13, perValue: { squash: { stiffness: 420, damping: 15 } } },
  );

  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      width.current = el.clientWidth;
      spring.jump({});
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => {
      watch.disconnect();
      loop.current?.stop();
    };
  }, [spring, count]);

  const go = (to: number) => {
    if (to === index) {
      spring.kick({ squash: 5 });
      return;
    }
    setIndex(to);
    onChange?.(to);
    if (reduced) {
      Object.assign(flight, { from: to, to, x: to, t: 1 });
      setCarried(to);
      spring.jump(Object.fromEntries(shown.map((_, i) => [slots[i], i === to ? 1 : 0])));
      return;
    }
    loop.current?.stop();
    const from = flight.x;
    const way = Math.sign(to - from) || 1;
    const time = 0.42 + Math.abs(to - from) * 0.045;
    Object.assign(flight, { from, to, t: 0 });
    // The bar springs back as the ball pushes off.
    spring.to(Object.fromEntries([...shown.map((_, i) => [slots[i], 0]), ["squash", 0]]));
    spring.kick({ [slots[index]]: 9, squash: -5 });
    let swapped = false;
    const turned = flight.face;
    loop.current = createLoop((dt) => {
      flight.t = Math.min(1, flight.t + dt / time);
      flight.x = lerp(from, to, flight.t);
      flight.face = turned + way * 360 * flight.t;
      if (spin.current) spin.current.style.transform = `rotate(${flight.face.toFixed(1)}deg)`;
      if (!swapped && flight.t > 0.5) {
        swapped = true;
        setCarried(to);
      }
      if (flight.t < 1) {
        // Keeps drawing while the springs are at rest.
        spring.kick({ squash: 0.001 });
        return true;
      }
      flight.face = 0;
      if (spin.current) spin.current.style.transform = "";
      spring.to({ [slots[to]]: 1 });
      spring.kick({ [slots[to]]: 17, squash: 8 });
      // The knock travels outwards, weaker each time.
      shown.forEach((_, i) => {
        const far = Math.abs(i - to);
        if (far) setTimeout(() => spring.kick({ [slots[i]]: -11 / far }), far * 55);
      });
      return false;
    });
    loop.current.start();
  };

  return (
    <nav ref={root} aria-label={label} className={cn("@container relative w-full max-w-md select-none", className)} style={{ height: BAR }}>
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible drop-shadow-[0_14px_22px_rgb(0_0_0/0.2)]">
        <path ref={skin} className="fill-primary" />
        <path ref={shine} fill="none" className="stroke-primary-foreground" strokeOpacity="0.28" strokeWidth="1.25" />
      </svg>
      <span
        ref={ball}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 z-10 grid place-items-center rounded-full bg-accent text-accent-foreground shadow-[inset_0_-7px_12px_rgb(0_0_0/0.22),inset_0_5px_8px_rgb(255_255_255/0.4),0_8px_14px_rgb(0_0_0/0.28)] [&_svg]:size-6"
        style={{ width: BALL, height: BALL }}
      >
        <span ref={spin}>{shown[carried]?.icon}</span>
      </span>
      <ul className="relative flex h-full" style={{ paddingInline: PAD }}>
        {shown.map((item, i) => {
          const on = i === index;
          const Tag = item.href ? "a" : "button";
          return (
            <li key={item.label} className="min-w-0 flex-1">
              <Tag
                {...(item.href ? { href: item.href } : { type: "button" as const })}
                ref={(el: HTMLElement | null) => {
                  tabs.current[i] = el;
                }}
                aria-current={on ? "page" : undefined}
                onClick={() => go(i)}
                onKeyDown={(e: React.KeyboardEvent) => {
                  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                  if (!by) return;
                  e.preventDefault();
                  tabs.current[(i + by + count) % count]?.focus();
                }}
                className="group flex size-full flex-col items-center justify-end gap-1.5 rounded-2xl pb-3 text-primary-foreground focus-visible:outline-2 focus-visible:-outline-offset-6 focus-visible:outline-primary-foreground"
              >
                <span
                  aria-hidden
                  className={cn(
                    "relative transition-[opacity,translate,scale] duration-300 motion-reduce:transition-none [&_svg]:size-5.5",
                    on ? "translate-y-3 scale-50 opacity-0" : "group-hover:-translate-y-0.5",
                  )}
                >
                  {item.icon}
                  {!!item.badge && (
                    <span className="absolute -top-2 left-3.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[0.6875rem] leading-none font-semibold text-accent-foreground tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className={cn("max-w-full truncate text-xs leading-none", on ? "font-semibold @max-[17rem]:max-w-none" : "font-medium @max-[17rem]:sr-only")}>
                  {item.label}
                  {!!item.badge && <span className="sr-only">, {item.badge} new</span>}
                </span>
              </Tag>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
