"use client";
/**
 * Pricing3d: solid plan cards standing in a shallow arc. Change the billing period and each one turns over to its new price; pick a plan and it steps forward.
 *
 * Use when: a landing page has two to four plans billed two ways and the price switch should be the moment people remember.
 *
 * Usage:
 * ```tsx
 * <Pricing3d
 *   periods={["Monthly", "Yearly"]}
 *   plans={[
 *     { name: "Solo", prices: ["$12", "$9"], features: ["1 seat", "Unlimited projects"], cta: { label: "Start with Solo", href: "/start" } },
 *     { name: "Team", featured: true, prices: ["$32", "$24"], features: ["10 seats", "Shared library"], cta: { label: "Start with Team", href: "/start" } },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePointer } from "@/lib/motion";

export type Plan3D = {
  name: string;
  description?: string;
  /** One price for each period, in the same order. */
  prices: [string, string];
  /** Small text after the price, like "per month". One for each period, or one for both. */
  per?: string | [string, string];
  /** Shown on the second side, like "Save $96 a year". */
  saving?: string;
  features: string[];
  cta: { label: string; href: string };
  /** Starts in front. */
  featured?: boolean;
};

export type Pricing3dProps = {
  periods: [string, string];
  /** Two to four plans. */
  plans: Plan3D[];
  className?: string;
};

const DEEP = 18;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function Pricing3d({ periods, plans, className }: Pricing3dProps) {
  const [period, setPeriod] = React.useState(0);
  // Half turns so far, so the cards always keep turning the same way.
  const [turns, setTurns] = React.useState(0);
  const [front, setFront] = React.useState(() => Math.max(0, plans.findIndex((p) => p.featured)));
  const stage = React.useRef<HTMLUListElement>(null);
  const middle = (plans.length - 1) / 2;

  usePointer(
    stage,
    ({ x, y, active }) => {
      stage.current?.style.setProperty("--look-x", `${((0.5 - y) * 5 * active).toFixed(2)}deg`);
      stage.current?.style.setProperty("--look-y", `${((x - 0.5) * 9 * active).toFixed(2)}deg`);
    },
    { speed: 7 },
  );

  const choose = (next: number) => {
    if (next === period) return;
    setPeriod(next);
    setTurns(turns + 1);
  };

  const face = (plan: Plan3D, i: number, side: number) => {
    const shown = side === period;
    const lead = i === front;
    const per = typeof plan.per === "string" ? plan.per : plan.per?.[side];
    return (
      <div
        key={side}
        aria-hidden={!shown}
        inert={!shown}
        style={{ transform: `rotateY(${side * 180}deg) translateZ(${DEEP / 2}px)` }}
        className={cn(
          "flex flex-col rounded-ui border p-6 backface-hidden [grid-area:1/1]",
          lead ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-surface text-foreground",
        )}
      >
        <h3 className="flex items-center justify-between gap-3 text-lg font-semibold tracking-tight">
          {plan.name}
          <button
            type="button"
            aria-pressed={lead}
            aria-label={`Look closer at ${plan.name}`}
            onClick={() => setFront(i)}
            className={cn("grid size-6 cursor-pointer place-items-center rounded-full border border-current after:absolute after:inset-0 after:content-['']", lead && "after:hidden", focus)}
          >
            {lead && <span aria-hidden className="size-3 rounded-full bg-current" />}
          </button>
        </h3>
        {plan.description && <p className={cn("mt-1 text-sm", !lead && "text-muted")}>{plan.description}</p>}
        <p className="mt-6 flex items-baseline gap-2">
          <span className="display text-5xl tabular-nums">{plan.prices[side]}</span>
          {per && <span className={cn("text-sm", !lead && "text-muted")}>{per}</span>}
        </p>
        <p className={cn("mt-2 min-h-5 text-sm font-medium", !lead && "text-foreground")}>{side === 1 && plan.saving}</p>
        <ul className="mt-5 mb-7 flex flex-col gap-2.5 text-sm">
          {plan.features.map((feature) => (
            <li key={feature} className="flex gap-2.5">
              <Check aria-hidden strokeWidth={2.5} className={cn("mt-0.5 size-4 shrink-0", !lead && "text-accent")} />
              {feature}
            </li>
          ))}
        </ul>
        <a
          href={plan.cta.href}
          className={cn(
            "relative z-10 mt-auto inline-flex h-11 items-center justify-center rounded-control px-5 text-sm font-medium transition-colors motion-reduce:transition-none",
            lead ? "bg-primary-foreground text-primary hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current" : cn("border border-border bg-surface-2 text-foreground hover:border-foreground/40", focus),
          )}
        >
          {plan.cta.label}
        </a>
      </div>
    );
  };

  return (
    <div className={cn("@container w-full max-w-5xl", className)}>
      <div role="group" aria-label="Billing period" className="relative mx-auto grid w-fit grid-cols-2 rounded-control border border-border bg-surface-2 p-1">
        <span
          aria-hidden
          style={{ transform: `translateX(${period * 100}%)` }}
          className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-control bg-surface shadow-ui transition-transform duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none"
        />
        {periods.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={period === i}
            onClick={() => choose(i)}
            className={cn("relative h-10 cursor-pointer rounded-control px-5 text-sm font-medium transition-colors motion-reduce:transition-none", period === i ? "text-foreground" : "text-muted hover:text-foreground", focus)}
          >
            {name}
          </button>
        ))}
      </div>
      <ul
        ref={stage}
        style={{ "--count": plans.length } as React.CSSProperties}
        className="mt-10 grid gap-8 perspective-[1500px] @3xl:grid-cols-[repeat(var(--count),minmax(0,1fr))] @3xl:gap-5 @3xl:px-4 @3xl:pt-4 @3xl:pb-10"
      >
        {plans.map((plan, i) => {
          const away = i - front;
          return (
            // Three turns, each on its own element so each keeps its own timing: the arc, the pointer, the flip.
            <li
              key={plan.name}
              style={{ "--arc": `translateZ(${away ? -40 : 70}px) translateX(${(i - middle) * -1.5}%) rotateY(${away * -11}deg)` } as React.CSSProperties}
              className="transition-transform duration-700 ease-[cubic-bezier(0.2,1.2,0.35,1)] transform-3d motion-reduce:transition-none @3xl:transform-(--arc)"
            >
              <div style={{ transform: "rotateX(var(--look-x, 0deg)) rotateY(var(--look-y, 0deg))" }} className="relative h-full transform-3d">
                <div
                  style={{ transform: `rotateY(${turns * 180}deg)`, transitionDelay: `${i * 90}ms` }}
                  className="relative grid h-full transition-transform duration-1000 ease-[cubic-bezier(0.35,1.35,0.45,1)] transform-3d motion-reduce:transition-none"
                >
                  {/* The card's thickness: a stack of slices between its two faces. */}
                  {Array.from({ length: 7 }, (_, k) => (
                    <span
                      key={k}
                      aria-hidden
                      style={{ transform: `translateZ(${((k + 0.5) / 7 - 0.5) * DEEP}px)` }}
                      className={cn("rounded-ui transition-colors duration-500 [grid-area:1/1]", i === front ? "bg-accent" : "bg-[color-mix(in_oklab,var(--foreground)_24%,var(--background))]")}
                    />
                  ))}
                  {[0, 1].map((side) => face(plan, i, side))}
                </div>
                <span
                  aria-hidden
                  className={cn("absolute inset-x-[8%] -bottom-7 h-6 rounded-[50%] bg-black/25 blur-lg transition-opacity duration-700 motion-reduce:transition-none", i !== front && "opacity-50")}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
