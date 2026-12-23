"use client";
/**
 * SwingMegaMenu: a site header whose dropdown hangs from it on two cords, like a shop sign. Moving
 * between links slides the sign along, reshapes it and sets it swinging.
 *
 * Use when: a marketing site has two to five dropdowns and wants moving between them to feel physical.
 *
 * Usage:
 * ```tsx
 * <SwingMegaMenu
 *   brand="Northwind"
 *   items={[
 *     { label: "Product", width: 560, panel: <ProductLinks /> },
 *     { label: "Learn", width: 380, panel: <LearnLinks /> },
 *     { label: "Pricing", href: "/pricing" },
 *   ]}
 *   actions={<a href="/start">Start free</a>}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type SwingMegaMenuItem = {
  label: string;
  /** A plain link. Give either href or panel. */
  href?: string;
  /** What hangs under the link. */
  panel?: React.ReactNode;
  /** The panel's width in pixels. It shrinks if there is less room. */
  width?: number;
};

export type SwingMegaMenuProps = {
  brand: React.ReactNode;
  brandHref?: string;
  items: SwingMegaMenuItem[];
  /** Right side of the bar, like sign-in and a button. */
  actions?: React.ReactNode;
  /** Opens this item's panel the first time the header is on screen. */
  defaultOpen?: string;
  className?: string;
};

/** Length of the cords between the bar and the sign. */
const CORD = 18;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function SwingMegaMenu({ brand, brandHref = "/", items, actions, defaultOpen, className }: SwingMegaMenuProps) {
  const id = React.useId();
  const root = React.useRef<HTMLElement>(null);
  const sign = React.useRef<HTMLDivElement>(null);
  const board = React.useRef<HTMLDivElement>(null);
  const triggers = React.useRef<(HTMLElement | null)[]>([]);
  const panels = React.useRef<(HTMLDivElement | null)[]>([]);
  const closing = React.useRef(0);
  const [open, setOpen] = React.useState<number | null>(null);
  const [phone, setPhone] = React.useState(false);
  const [section, setSection] = React.useState<number | null>(null);
  const was = React.useRef<number | null>(null);

  const spring = useSpring(
    { x: 0, w: 480, h: 240, fall: -96, sway: 0 },
    ({ x, w, h, fall, sway }, speed) => {
      if (!sign.current || !board.current) return;
      const width = Math.max(120, w);
      sign.current.style.width = `${width.toFixed(1)}px`;
      sign.current.style.transform = `translateX(${(x - width / 2).toFixed(1)}px) rotateX(${fall.toFixed(2)}deg) rotateZ(${clamp(sway - speed.x * 0.0022, -9, 9).toFixed(2)}deg)`;
      sign.current.style.visibility = fall < -88 ? "hidden" : "visible";
      sign.current.style.setProperty("--shade", clamp(Math.abs(fall) / 100, 0, 0.6).toFixed(3));
      board.current.style.height = `${Math.max(60, h).toFixed(1)}px`;
    },
    {
      stiffness: 210,
      damping: 24,
      perValue: { fall: { stiffness: 130, damping: 8.5 }, sway: { stiffness: 90, damping: 5 }, h: { stiffness: 230, damping: 21 } },
    },
  );

  const place = React.useCallback(
    (i: number, instant: boolean) => {
      const [bar, trigger, panel] = [root.current, triggers.current[i], panels.current[i]];
      if (!bar || !trigger || !panel) return;
      const [a, b] = [bar.getBoundingClientRect(), trigger.getBoundingClientRect()];
      const w = panel.offsetWidth;
      const x = clamp(b.left + b.width / 2 - a.left, w / 2 + 12, Math.max(w / 2 + 12, a.width - w / 2 - 12));
      const goal = { x, w, h: panel.offsetHeight };
      if (instant) spring.jump(goal);
      else spring.to(goal);
    },
    [spring],
  );

  React.useLayoutEffect(() => {
    const before = was.current;
    was.current = open;
    if (open === null) {
      if (before !== null) spring.to({ fall: -96 });
      return;
    }
    place(open, before === null);
    spring.to({ fall: 0 });
    // Passing along the bar knocks the sign, so it keeps rocking after it arrives.
    if (before !== null) spring.kick({ fall: -150, sway: before < open ? -34 : 34 });
    else spring.kick({ sway: 16 });
  }, [open, place, spring]);

  React.useEffect(() => {
    if (open === null) return;
    const again = () => place(open, true);
    window.addEventListener("resize", again);
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("pointerdown", away);
    return () => {
      window.removeEventListener("resize", again);
      document.removeEventListener("pointerdown", away);
    };
  }, [open, place]);

  const first = defaultOpen === undefined ? -1 : items.findIndex((item) => item.label === defaultOpen);
  React.useEffect(() => {
    if (first < 0 || !root.current) return;
    let timer = 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      observer.disconnect();
      timer = window.setTimeout(() => setOpen((now) => now ?? first), 350);
    });
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [first]);

  React.useEffect(() => () => clearTimeout(closing.current), []);
  const hover = (i: number | null) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(closing.current);
    if (i !== null) setOpen(items[i].panel ? i : null);
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(closing.current);
    closing.current = window.setTimeout(() => setOpen(null), 260);
  };

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (open !== null) triggers.current[open]?.focus();
      setOpen(null);
      setPhone(false);
      return;
    }
    const here = triggers.current.indexOf(document.activeElement as HTMLElement);
    if (here < 0) return;
    if (e.key === "ArrowDown" && items[here].panel) {
      e.preventDefault();
      setOpen(here);
      // The panel can take focus once it has opened.
      requestAnimationFrame(() => panels.current[here]?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true }));
    }
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = (here + by + items.length) % items.length;
    triggers.current[next]?.focus();
    if (open !== null) setOpen(items[next].panel ? next : null);
  };

  return (
    <header
      ref={root}
      onKeyDown={keys}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(null)}
      className={cn("@container relative z-40 w-full text-foreground", className)}
    >
      <div className="relative z-10 flex h-16 items-center gap-4 border-b border-border bg-background px-5">
        <div className="flex flex-1">
          <a href={brandHref} className={cn("rounded-control text-base font-semibold whitespace-nowrap", focus)}>
            {brand}
          </a>
        </div>
        <nav aria-label="Main" className="hidden @3xl:block" onPointerLeave={leave}>
          <ul className="flex">
            {items.map((item, i) => {
              const look = cn("flex h-10 items-center rounded-control px-4 text-sm font-medium transition-colors", open === i ? "bg-surface-2 text-foreground" : "text-muted hover:text-foreground", focus);
              const hold = (el: HTMLElement | null) => {
                triggers.current[i] = el;
              };
              return (
                <li key={item.label} onPointerEnter={hover(i)}>
                  {item.panel ? (
                    <button
                      ref={hold}
                      type="button"
                      aria-expanded={open === i}
                      aria-controls={`${id}-${i}`}
                      // A mouse has already opened it by pointing.
                      onClick={(e) => setOpen(open === i && (e.nativeEvent as PointerEvent).pointerType !== "mouse" ? null : i)}
                      className={look}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <a ref={hold} href={item.href} className={look}>
                      {item.label}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center justify-end gap-2 @3xl:flex-1">{actions}</div>
        <button
          type="button"
          aria-expanded={phone}
          aria-controls={`${id}-phone`}
          onClick={() => setPhone(!phone)}
          className={cn("h-10 rounded-control border border-border px-4 text-sm font-medium @3xl:hidden", focus)}
        >
          {phone ? "Close" : "Menu"}
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-16 hidden perspective-[1100px] @3xl:block">
        <div ref={sign} className="absolute top-0 left-0 origin-top" style={{ visibility: "hidden" }} onPointerEnter={hover(null)} onPointerLeave={leave}>
          {[18, 82].map((left) => (
            <span key={left} aria-hidden className="absolute top-0 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${left}%`, height: CORD + 9 }}>
              <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-foreground" />
            </span>
          ))}
          {/* Lets the cursor cross from the bar to the sign. */}
          <span aria-hidden className={cn("absolute inset-x-0 top-0", open !== null && "pointer-events-auto")} style={{ height: CORD }} />
          <div
            ref={board}
            style={{ marginTop: CORD }}
            className={cn(
              "relative -z-10 overflow-clip rounded-ui border border-border bg-background shadow-[0_24px_50px_-12px_rgb(0_0_0/0.3)] after:pointer-events-none after:absolute after:inset-0 after:bg-black after:opacity-(--shade)",
              open !== null && "pointer-events-auto",
            )}
          >
            {items.map(
              (item, i) =>
                item.panel && (
                  <div
                    key={item.label}
                    ref={(el) => {
                      panels.current[i] = el;
                    }}
                    id={`${id}-${i}`}
                    inert={open !== i}
                    className={cn(
                      "absolute top-0 left-1/2 transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none",
                      open === i ? "opacity-100" : "opacity-0",
                    )}
                    style={{
                      width: `min(${item.width ?? 480}px, 100cqi - 24px)`,
                      translate: open === null || open === i ? "-50%" : i < open ? "calc(-50% - 90px)" : "calc(-50% + 90px)",
                    }}
                  >
                    {item.panel}
                  </div>
                ),
            )}
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 top-16 perspective-[900px] @3xl:hidden">
        <nav
          id={`${id}-phone`}
          aria-label="Main"
          inert={!phone}
          className={cn(
            "max-h-[calc(100svh-4rem)] origin-top overflow-y-auto border-b border-border bg-background shadow-2xl transition-[transform,opacity,visibility] motion-reduce:transition-none",
            phone ? "duration-700 ease-[cubic-bezier(0.2,1.7,0.4,1)]" : "invisible -rotate-x-90 opacity-0 duration-200",
          )}
        >
          <ul className="divide-y divide-border px-5">
            {items.map((item, i) => (
              <li key={item.label}>
                {item.panel ? (
                  <>
                    <button
                      type="button"
                      aria-expanded={section === i}
                      onClick={() => setSection(section === i ? null : i)}
                      className={cn("flex h-14 w-full items-center justify-between text-left font-medium", focus)}
                    >
                      {item.label}
                      <span aria-hidden className={cn("size-2 border-r-2 border-b-2 border-current transition-[rotate] duration-300 motion-reduce:transition-none", section === i ? "rotate-225" : "rotate-45")} />
                    </button>
                    <div inert={section !== i} className={cn("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", section === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                      <div className="-mx-5 min-h-0 overflow-hidden">{phone && item.panel}</div>
                    </div>
                  </>
                ) : (
                  <a href={item.href} className={cn("flex h-14 items-center font-medium", focus)}>
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
