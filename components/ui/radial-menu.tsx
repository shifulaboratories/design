"use client";
/**
 * RadialMenu: options that fan out around a button like a hand of cards, on a disc that tips towards
 * the cursor in 3D. Click one, or press, flick towards it and let go.
 *
 * Use when: people repeat the same few actions often and should learn them by direction, like tools
 * on a canvas, reactions or player controls.
 *
 * Usage:
 * ```tsx
 * <RadialMenu
 *   label="Tools"
 *   items={[
 *     { label: "Draw", icon: <Pencil />, onSelect: draw },
 *     { label: "Erase", icon: <Eraser />, onSelect: erase },
 *     { label: "Fill", icon: <PaintBucket />, onSelect: fill },
 *     { label: "Crop", icon: <Crop />, onSelect: crop },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, usePointer } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type RadialMenuItem = { label: string; icon: React.ReactNode; onSelect?: () => void };

export type RadialMenuProps = {
  /** Accessible name of the button in the middle. */
  label: string;
  /** Three to eight. The first sits at the top and the rest follow clockwise. */
  items: RadialMenuItem[];
  /** Icon on the button while closed. */
  icon?: React.ReactNode;
  /** Diameter of the open disc, in pixels. */
  size?: number;
  defaultOpen?: boolean;
  className?: string;
};

const HUB = 76;
/** How far the disc lies back when the cursor is away, in degrees. */
const REST = 24;

/** One slice of the ring, pointing up, as a clip path. Every option uses it, turned to its own angle. */
function slicePath(size: number, count: number) {
  const [middle, outer, inner] = [size / 2, size / 2 - 2, HUB / 2 + 9];
  const gap = 3.5;
  const point = (radius: number, side: number) => {
    // The gap is the same width at both radii, so the edges of neighbours run parallel.
    const half = Math.PI / count - gap / radius;
    return `${(middle + Math.sin(half * side) * radius).toFixed(2)} ${(middle - Math.cos(half * side) * radius).toFixed(2)}`;
  };
  return `path("M ${point(outer, -1)} A ${outer} ${outer} 0 0 1 ${point(outer, 1)} L ${point(inner, 1)} A ${inner} ${inner} 0 0 0 ${point(inner, -1)} Z")`;
}

export function RadialMenu({ label, items, icon = <Plus />, size = 288, defaultOpen = false, className }: RadialMenuProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(defaultOpen);
  const [active, setActive] = React.useState(-1);
  const root = React.useRef<HTMLDivElement>(null);
  const hub = React.useRef<HTMLButtonElement>(null);
  const disc = React.useRef<HTMLDivElement>(null);
  const slices = React.useRef<(HTMLDivElement | null)[]>([]);
  /** The press already did its job, so the click it ends in should do nothing. */
  const handled = React.useRef(false);
  /** Opened with a key, so focus moves into the menu. */
  const fromKeyboard = React.useRef(false);
  const clip = slicePath(size, items.length);
  const turn = 360 / items.length;
  // At rest it lies back a little, so its thickness shows.
  const lean = React.useRef({ x: REST, y: 0 });

  const draw = (out: number) => {
    if (!disc.current) return;
    disc.current.style.visibility = out < 0.01 ? "hidden" : "";
    disc.current.style.transform = `rotateX(${lean.current.x + (1 - out) * 62}deg) rotateY(${lean.current.y}deg) scale(${0.35 + 0.65 * out})`;
    disc.current.style.opacity = String(clamp(out * 2.2));
    slices.current.forEach((slice, i) => {
      if (!slice) return;
      // All the slices start stacked at the top, then deal themselves round the circle.
      const at = i * turn * out;
      slice.style.transform = `rotate(${at}deg)`;
      slice.style.setProperty("--upright", `${-at}deg`);
    });
  };
  const spring = useSpring({ out: defaultOpen ? 1 : 0 }, ({ out }) => draw(out), { stiffness: 210, damping: 19 });
  React.useEffect(() => {
    spring.to({ out: open ? 1 : 0 });
    if (!open || !fromKeyboard.current || !disc.current) return;
    fromKeyboard.current = false;
    // A hidden disc can't take focus, and it is still hidden before its first frame.
    disc.current.style.visibility = "";
    disc.current.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
  }, [spring, open]);

  usePointer(
    root,
    ({ x, y, active: near }) => {
      lean.current = { x: REST * (1 - near * 0.6) + (0.5 - y) * 34 * near, y: (x - 0.5) * 34 * near };
      draw(spring.values.out);
    },
    { disabled: !open },
  );

  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const buttons = () => [...(disc.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
  const close = (refocus = true) => {
    setOpen(false);
    setActive(-1);
    if (refocus) hub.current?.focus({ preventScroll: true });
  };
  const choose = (i: number) => {
    items[i]?.onSelect?.();
    close();
  };

  const keys = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") return close();
    if (e.key === "Tab") return close(false);
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : by ? (at === -1 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length) : -1;
    if (next === -1) return;
    e.preventDefault();
    all[next].focus();
  };

  /** The option under a point, for press, flick and let go. */
  const under = (x: number, y: number) => buttons().findIndex((b) => b.contains(document.elementFromPoint(x, y)));

  return (
    <div
      ref={root}
      onKeyDown={keys}
      className={cn("relative grid place-items-center", !open && "pointer-events-none", className)}
      style={{ width: size, height: size }}
    >
      {/* The slices are turned squares, so their unseen corners would make a phone scroll sideways. */}
      <div className="pointer-events-none absolute -inset-x-4 inset-y-0 overflow-x-clip perspective-[900px]">
        <div
          ref={disc}
          role="menu"
          id={id}
          aria-label={label}
          inert={!open}
          className="absolute inset-x-4 inset-y-0 transform-3d"
          style={{ visibility: defaultOpen ? undefined : "hidden" }}
          onPointerLeave={() => setActive(-1)}
        >
          <div aria-hidden className="absolute inset-[6%] rounded-full shadow-[0_26px_44px_rgb(0_0_0/0.42)] [transform:translateZ(-30px)]" />
          {items.map((item, i) => (
            <div
              key={item.label}
              role="none"
              ref={(el) => {
                slices.current[i] = el;
              }}
              className="pointer-events-none absolute inset-0 transform-3d"
            >
              {/* Lower copies give the slice its thickness when the disc tips. */}
              {[-15, -12, -9, -6, -3].map((z) => (
                <div key={z} aria-hidden className="absolute inset-0 bg-[color-mix(in_oklab,var(--foreground)_28%,var(--background))]" style={{ clipPath: clip, transform: `translateZ(${z}px)` }} />
              ))}
              <div aria-hidden className="absolute inset-0 bg-background" style={{ clipPath: clip }} />
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-label={item.label}
                onClick={() => choose(i)}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(-1)}
                className={cn(
                  "pointer-events-auto absolute inset-0 cursor-pointer text-foreground outline-none transition-[background-color,color,transform] duration-200 focus-visible:bg-accent focus-visible:text-accent-foreground motion-reduce:transition-none [&_svg]:size-6",
                  active === i ? "bg-accent text-accent-foreground [transform:translateZ(16px)]" : "bg-surface [transform:translateZ(1px)]",
                )}
                style={{ clipPath: clip }}
              >
                <span aria-hidden className="absolute left-1/2 grid size-10 place-items-center" style={{ top: (size / 2 - HUB / 2) / 2 - 24, transform: "translateX(-50%) rotate(var(--upright, 0deg))" }}>
                  {item.icon}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <button
        ref={hub}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          handled.current = !open;
          e.currentTarget.setPointerCapture(e.pointerId);
          setOpen(true);
        }}
        onPointerMove={(e) => {
          if (e.buttons && open) setActive(under(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => {
          const i = under(e.clientX, e.clientY);
          if (i === -1) return;
          handled.current = true;
          choose(i);
        }}
        onClick={(e) => {
          if (handled.current && e.detail !== 0) return;
          if (open) return close();
          fromKeyboard.current = e.detail === 0;
          setOpen(true);
        }}
        className="pointer-events-auto relative z-10 grid touch-none place-items-center rounded-full bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.25),inset_0_-3px_0_rgb(0_0_0/0.18),0_10px_22px_-8px_rgb(0_0_0/0.5)] transition-transform duration-200 select-none active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&_svg]:size-6"
        style={{ width: HUB, height: HUB }}
      >
        {active !== -1 ? <span className="max-w-full px-1 text-xs font-medium">{items[active]?.label}</span> : <span aria-hidden>{open ? <X /> : icon}</span>}
      </button>
    </div>
  );
}
