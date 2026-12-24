"use client";
/**
 * VaultUnlock: a bank vault door in front of your content. Press it and the wheel spins, the bolts pull back, the door swings out on its hinge and the camera moves through into what was locked.
 *
 * Use when: early access, a paid plan, a private file or a reward opens up and the moment deserves more than a page change.
 *
 * Usage:
 * ```tsx
 * <VaultUnlock open={open} onOpenChange={setOpen} label="Open early access">
 *   <InviteDetails />
 * </VaultUnlock>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { usePointer } from "@/lib/motion";

export type VaultUnlockProps = {
  /** What is behind the door. It can't be reached or read out until the door is open. */
  children: React.ReactNode;
  /** Control it yourself, or leave it out and the vault keeps track. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** What pressing the door does, for screen readers and the plate under the door. */
  label?: string;
  /** Not allowed in yet: pressing rattles the wheel and calls onDenied instead of opening. */
  locked?: boolean;
  onDenied?: () => void;
  className?: string;
};

const BOLTS = 12;
const LAYERS = 12;
const spokes = [0, 72, 144, 216, 288];

/** Lathe-turned steel: light fans out from the middle and swings round with the pointer. */
const steel = (from: string, light: string, mid: string, dark: string) =>
  `repeating-radial-gradient(circle at center, rgb(255 255 255 / 0.05) 0 1px, rgb(0 0 0 / 0.05) 1px 3px), conic-gradient(from calc(var(--light, 0deg) + ${from}), ${mid}, ${light} 7%, ${mid} 14%, ${dark} 26%, ${mid} 38%, ${light} 47%, ${mid} 56%, ${dark} 72%, ${mid} 88%, ${mid})`;
const door = steel("20deg", "oklch(0.93 0.006 250)", "oklch(0.7 0.01 250)", "oklch(0.47 0.014 250)");
const inner = steel("65deg", "oklch(0.88 0.006 250)", "oklch(0.62 0.012 250)", "oklch(0.4 0.014 250)");
const frame = steel("-30deg", "oklch(0.66 0.012 250)", "oklch(0.44 0.014 250)", "oklch(0.27 0.014 250)");
const brass = steel("40deg", "oklch(0.95 0.07 90)", "oklch(0.76 0.11 82)", "oklch(0.52 0.09 72)");

export function VaultUnlock({ children, open: controlled, onOpenChange, label = "Open the vault", locked = false, onDenied, className }: VaultUnlockProps) {
  const [own, setOwn] = React.useState(false);
  const open = controlled ?? own;
  const root = React.useRef<HTMLDivElement>(null);
  const wheel = React.useRef<HTMLSpanElement>(null);
  const [denied, setDenied] = React.useState(0);

  usePointer(root, ({ x, y }) => root.current?.style.setProperty("--light", `${((x - 0.5) * 70 + (y - 0.5) * 40).toFixed(1)}deg`), { speed: 6, disabled: open });

  const press = () => {
    if (locked) {
      setDenied(denied + 1);
      onDenied?.();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        wheel.current?.animate(
          [0, 16, -9, 13, -6, 4, 0].map((turn) => ({ rotate: `${turn}deg` })),
          { duration: 520, easing: "ease-out" },
        );
      return;
    }
    setOwn(true);
    onOpenChange?.(true);
  };

  /** Each part has its place in the sequence, and a different one on the way back. */
  const step = (property: string, seconds: number, opening: number, closing: number, ease = "cubic-bezier(0.6, 0, 0.2, 1)"): React.CSSProperties => ({
    transitionProperty: property,
    transitionDuration: `${seconds}s`,
    transitionDelay: `${open ? opening : closing}s`,
    transitionTimingFunction: ease,
  });
  const still = "motion-reduce:transition-none!";

  return (
    <div ref={root} className={cn("@container relative isolate grid min-h-[27rem] w-full overflow-clip rounded-ui border border-border bg-background text-foreground", className)}>
      <div
        inert={!open}
        className={cn("grid place-items-center p-6", still)}
        style={{ opacity: open ? 1 : 0, scale: open ? "1" : "0.8", ...step("opacity, scale", 1, open ? 2.35 : 0, 0) }}
      >
        {children}
      </div>

      {/* The wall, the door and everything on it. It all grows past the viewer at the end. */}
      <div
        inert={open}
        className={cn("absolute inset-0 z-10 [--d:min(66cqw,20rem)]", still, open && "pointer-events-none")}
        style={{
          transform: open ? "scale(3.4)" : "none",
          opacity: open ? 0 : 1,
          visibility: open ? "hidden" : "visible",
          transitionProperty: "transform, opacity, visibility",
          transitionDuration: open ? "1.1s, 0.5s, 0s" : "0.7s, 0.4s, 0s",
          transitionDelay: open ? "2.05s, 2.5s, 3.2s" : "0s",
          transitionTimingFunction: "cubic-bezier(0.7, 0, 0.6, 1)",
        }}
      >
        {/* Wall plates, with a round hole. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-[oklch(0.3_0.012_250)] [mask:radial-gradient(circle_at_center,transparent_calc(var(--d)*0.5),#000_calc(var(--d)*0.5+1px))]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, rgb(255 255 255 / 0.16), transparent 62%), repeating-linear-gradient(90deg, rgb(0 0 0 / 0.55) 0 2px, rgb(255 255 255 / 0.1) 2px 3px, transparent 3px 112px), repeating-linear-gradient(0deg, rgb(0 0 0 / 0.5) 0 2px, rgb(255 255 255 / 0.08) 2px 3px, transparent 3px 108px)",
            backgroundPosition: "center",
          }}
        />
        {/* The light inside, seen once the door moves. */}
        <div
          aria-hidden
          className={cn("absolute top-1/2 left-1/2 size-(--d) -translate-1/2 rounded-full", still)}
          style={{
            background: "radial-gradient(circle, color-mix(in oklab, var(--accent) 30%, white), color-mix(in oklab, var(--accent) 82%, white) 45%, color-mix(in oklab, var(--accent) 55%, black) 100%)",
            boxShadow: "inset 0 0 50px 12px rgb(0 0 0 / 0.55)",
            opacity: open ? 0 : 1,
            ...step("opacity", 0.7, 2.3, 0),
          }}
        />
        <div
          aria-hidden
          className={cn("absolute top-1/2 left-1/2 size-[calc(var(--d)*2)] -translate-1/2 rounded-full mix-blend-screen", still)}
          style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--accent) 75%, white) 24%, transparent 66%)", opacity: open ? 0.85 : 0, ...step("opacity", 0.9, 1.3, 0.2) }}
        />
        {/* The ring the door sits in, with a socket for each bolt. */}
        <div
          aria-hidden
          className="absolute top-1/2 left-1/2 size-[calc(var(--d)*1.24)] -translate-1/2 rounded-full shadow-[0_10px_40px_rgb(0_0_0/0.55),inset_0_2px_1px_rgb(255_255_255/0.35),inset_0_-2px_2px_rgb(0_0_0/0.5)] [mask:radial-gradient(circle,transparent_calc(var(--d)*0.5),#000_calc(var(--d)*0.5+1px))]"
          style={{ backgroundImage: frame }}
        >
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className="absolute top-1/2 left-1/2 size-[calc(var(--d)*0.032)] rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.9_0.01_250),oklch(0.42_0.01_250)_60%,oklch(0.22_0.01_250))] shadow-[0_1px_2px_rgb(0_0_0/0.7)]" style={{ transform: `translate(-50%, -50%) rotate(${i * 15 + 7.5}deg) translateX(calc(var(--d) * 0.575))` }} />
          ))}
        </div>

        <div className="absolute top-1/2 left-1/2 size-(--d) -translate-1/2 perspective-[1100px]">
          <button
            type="button"
            onClick={press}
            aria-label={label}
            className={cn(
              "group/door absolute inset-0 origin-[-4%_50%] cursor-pointer rounded-full transform-3d focus-visible:outline-3 focus-visible:outline-offset-[calc(var(--d)*0.13)] focus-visible:outline-accent",
              still,
            )}
            style={{ transform: open ? "rotateY(-118deg)" : "none", ...step("transform", open ? 1.35 : 1.1, 1.15, 0.45, "cubic-bezier(0.55, 0, 0.25, 1)") }}
          >
            {/* The thickness of the door: a stack of discs. */}
            {Array.from({ length: LAYERS }, (_, i) => (
              <span
                key={i}
                className="absolute rounded-full"
                style={{
                  inset: i > 6 ? "4%" : 0,
                  transform: `translateZ(calc(var(--d) * ${(-(i + 1) * 0.013).toFixed(3)}))`,
                  backgroundImage: i === LAYERS - 1 ? inner : undefined,
                  backgroundColor: i % 3 === 0 ? "oklch(0.56 0.012 250)" : "oklch(0.7 0.01 250)",
                }}
              />
            ))}
            <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_2px_rgb(255_255_255/0.4),inset_0_0_26px_rgb(0_0_0/0.45)]" style={{ backgroundImage: door }} />
            {/* Bolts, reaching across the gap into the ring. */}
            {Array.from({ length: BOLTS }, (_, i) => (
              <span key={i} className="absolute top-1/2 left-1/2" style={{ transform: `rotate(${i * 30}deg) translateX(calc(var(--d) * 0.385))` }}>
                <span
                  className={cn("absolute -top-[calc(var(--d)*0.022)] block h-[calc(var(--d)*0.044)] w-[calc(var(--d)*0.16)] rounded-[3px] bg-[linear-gradient(oklch(0.62_0.01_250),oklch(0.97_0.004_250)_32%,oklch(0.74_0.01_250)_55%,oklch(0.38_0.012_250))] shadow-[0_2px_5px_rgb(0_0_0/0.5)]", still)}
                  style={{ transform: open ? "translateX(-52%)" : "none", ...step("transform", 0.3, 0.75 + i * 0.022, 1.45 + i * 0.022, "cubic-bezier(0.3, 0, 0.2, 1.2)") }}
                />
              </span>
            ))}
            <span className="absolute inset-[15%] rounded-full shadow-[0_3px_14px_rgb(0_0_0/0.6),inset_0_2px_1px_rgb(255_255_255/0.6),inset_0_-2px_3px_rgb(0_0_0/0.45)]" style={{ backgroundImage: inner }} />
            <span className="absolute inset-[24%] rounded-full bg-[oklch(0.3_0.012_250)] shadow-[inset_0_5px_16px_rgb(0_0_0/0.75),0_1px_0_rgb(255_255_255/0.4)]" />
            {/* The wheel. */}
            <span ref={wheel} className="absolute inset-[19%] block">
              <span
                className={cn("block size-full transition-transform", still)}
                style={{ transform: open ? "rotate(-486deg)" : "none", ...step("transform", 1.05, 0, 1.6, "cubic-bezier(0.5, 0, 0.2, 1)") }}
              >
                <span className="block size-full transition-transform duration-300 group-hover/door:rotate-[-14deg] motion-reduce:transition-none">
                  {spokes.map((angle) => (
                    <span key={angle} className="absolute top-1/2 left-1/2 block" style={{ transform: `rotate(${angle - 90}deg)` }}>
                      <span className="absolute -top-[calc(var(--d)*0.019)] block h-[calc(var(--d)*0.038)] w-[calc(var(--d)*0.33)] rounded-full bg-[linear-gradient(oklch(0.97_0.05_92),oklch(0.76_0.11_82)_45%,oklch(0.48_0.08_70))] shadow-[0_6px_9px_rgb(0_0_0/0.5)]" />
                      <span className="absolute -top-[calc(var(--d)*0.034)] left-[calc(var(--d)*0.3)] block size-[calc(var(--d)*0.068)] rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.99_0.03_92),oklch(0.78_0.11_82)_45%,oklch(0.42_0.08_68))] shadow-[0_6px_9px_rgb(0_0_0/0.5)]" />
                    </span>
                  ))}
                  <span className="absolute inset-[13%] rounded-full shadow-[0_6px_10px_rgb(0_0_0/0.45)] [mask:radial-gradient(circle,transparent_60%,#000_61%)]" style={{ backgroundImage: brass }} />
                  <span className="absolute inset-[36%] rounded-full shadow-[0_5px_10px_rgb(0_0_0/0.6),inset_0_1px_1px_rgb(255_255_255/0.8)]" style={{ backgroundImage: brass }} />
                </span>
              </span>
              {/* A lamp in the hub: red is shut, green is open. */}
              <span
                key={denied}
                className={cn("absolute inset-[45%] rounded-full transition-colors duration-200", open ? "bg-success" : "bg-danger")}
                style={{
                  boxShadow: `inset 0 1px 2px rgb(255 255 255 / 0.7), 0 0 14px 2px ${open ? "var(--success)" : "var(--danger)"}, 0 0 0 3px oklch(0.25 0.02 80)`,
                  animation: denied ? "sd-vault-no 480ms steps(2, jump-none)" : undefined,
                }}
              />
            </span>
          </button>
        </div>
      </div>
      <style href="sd-vault-unlock" precedence="default">{`
        @keyframes sd-vault-no { 0%, 40%, 80% { opacity: 0.15; } 20%, 60%, 100% { opacity: 1; } }
      `}</style>
      <span role="status" className="sr-only">{open ? "Unlocked" : denied ? "Still locked" : ""}</span>
    </div>
  );
}
