"use client";

/**
 * CreditCard: a payment card with a real front, back and edge. Drag it or press the button to
 * spin it, or flip it yourself while someone types the security code.
 *
 * Use when: a checkout, wallet or billing page shows the card being added or used.
 *
 * Usage:
 * ```tsx
 * <CreditCard issuer="Northbank" number="4242424242424242" name="Ana Ruiz" expiry="08/29" cvc="123" />
 * ```
 */
import * as React from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDragSpin } from "@/lib/motion";

export type CreditCardProps = {
  /** Bank or brand name, top left. */
  issuer: string;
  /** Digits typed so far. Missing ones show as dots. Pass only what you may display. */
  number?: string;
  name?: string;
  expiry?: string;
  cvc?: string;
  /** Controls which side shows. Leave out to let the card manage it. */
  flipped?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
  /** Any CSS background for the card face. The text on it is white. */
  background?: string;
  className?: string;
};

const groups = (digits: string) => digits.replace(/\D/g, "").padEnd(16, "•").slice(0, 16).match(/.{4}/g)!;

export function CreditCard({
  issuer,
  number = "",
  name = "",
  expiry = "",
  cvc = "",
  flipped,
  onFlippedChange,
  background = "radial-gradient(circle at 85% 0%, oklch(0.48 0.13 265), transparent 60%), linear-gradient(135deg, oklch(0.3 0.06 265), oklch(0.17 0.03 265))",
  className,
}: CreditCardProps) {
  const stage = React.useRef<HTMLDivElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState(false);
  const back = flipped ?? inner;
  const at = React.useRef(back ? 180 : 0);

  const change = (next: boolean) => {
    setInner(next);
    if (next !== back) onFlippedChange?.(next);
  };
  const { spinTo } = useDragSpin(
    stage,
    ({ x, y }) => {
      if (!card.current) return;
      card.current.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
      // The light sweeps across once per half turn.
      card.current.style.setProperty("--sweep", `${(((y % 180) + 180) % 180) / 1.8}%`);
    },
    {
      initial: back ? 180 : 0,
      snap: 180,
      onSnap: (y) => {
        at.current = y;
        change(Math.abs(Math.round(y / 180)) % 2 === 1);
      },
    },
  );
  React.useEffect(() => {
    if ((Math.abs(Math.round(at.current / 180)) % 2 === 1) === back) return;
    at.current += 180;
    spinTo(at.current);
  }, [back, spinTo]);

  const last4 = number.replace(/\D/g, "").slice(12);
  const face = "absolute inset-0 overflow-hidden rounded-[5cqw] text-white backface-hidden";
  const sweep = (
    <span
      aria-hidden
      className="absolute inset-0"
      style={{
        backgroundImage: "linear-gradient(105deg, transparent 35%, rgb(255 255 255 / 0.22) 50%, transparent 65%)",
        backgroundSize: "300% 100%",
        backgroundPosition: "var(--sweep, 0%) 0",
      }}
    />
  );

  return (
    <div className={cn("flex w-full max-w-sm flex-col items-center gap-5", className)}>
      <div
        ref={stage}
        role="img"
        aria-label={`${issuer} card${last4 ? ` ending in ${last4}` : ""}, ${back ? "back" : "front"}`}
        className="@container w-full cursor-grab perspective-[1100px] select-none active:cursor-grabbing"
      >
        <div ref={card} className="relative aspect-[1.586] w-full transform-3d" style={{ transform: `rotateY(${back ? 180 : 0}deg)` }}>
          {/* Slices between the faces give the card a solid edge. */}
          {[-1.5, -0.75, 0, 0.75, 1.5].map((z) => (
            <span key={z} className="absolute inset-0 rounded-[5cqw] bg-[oklch(0.5_0.03_265)]" style={{ transform: `translateZ(${z}px)` }} />
          ))}
          <div className={face} style={{ background, transform: "translateZ(2px)" }}>
            <div className="flex h-full flex-col justify-between p-[6cqw]">
              <div className="flex items-center justify-between">
                <span className="text-[5.2cqw] font-semibold tracking-tight">{issuer}</span>
                <svg viewBox="0 0 24 24" className="size-[7cqw] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M7 8.5a6 6 0 0 1 0 7M11 6a10 10 0 0 1 0 12M15 3.500a14 14 0 0 1 0 17" />
                </svg>
              </div>
              <svg viewBox="0 0 44 32" className="w-[12cqw]">
                <rect width="44" height="32" rx="6" fill="oklch(0.83 0.09 88)" />
                <path d="M0 11h14v10H0M44 11H30v10h14M14 0v32M30 0v32" fill="none" stroke="oklch(0.55 0.08 80)" strokeWidth="1.2" />
              </svg>
              <div>
                <p className="flex justify-between font-mono text-[6.2cqw] leading-none tabular-nums">
                  {groups(number).map((g, i) => (
                    <span key={i}>{g}</span>
                  ))}
                </p>
                <div className="mt-[5cqw] flex justify-between text-[3.8cqw]">
                  <span className="truncate">{name || "Name on card"}</span>
                  <span className="tabular-nums">{expiry || "MM/YY"}</span>
                </div>
              </div>
            </div>
            {sweep}
          </div>
          <div className={face} style={{ background, transform: "rotateY(180deg) translateZ(2px)" }}>
            <div className="mt-[7cqw] h-[12cqw] bg-black/80" />
            <div className="mt-[6cqw] flex items-center gap-[3cqw] px-[6cqw]">
              <div className="h-[10cqw] flex-1 rounded-sm bg-[repeating-linear-gradient(0deg,rgb(255_255_255/0.85)_0_3px,rgb(255_255_255/0.65)_3px_6px)]" />
              <span className="rounded-sm bg-white px-[3cqw] py-[1.6cqw] font-mono text-[4.6cqw] text-black tabular-nums">{cvc.padEnd(3, "•")}</span>
            </div>
            <p className="mt-[5cqw] px-[6cqw] text-[max(0.5625rem,3.4cqw)]">{issuer}. If found, please return to any branch.</p>
            {sweep}
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-pressed={back}
        onClick={() => change(!back)}
        className="inline-flex h-9 items-center gap-2 rounded-control px-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <RotateCw aria-hidden className="size-4" />
        Show back
      </button>
    </div>
  );
}
