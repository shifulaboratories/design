"use client";

/** One screen in several themes. Scrolling wipes from each theme to the next; the names underneath jump to one. */
import * as React from "react";
import dynamic from "next/dynamic";
import { ThemeScope } from "@/components/site/preview-theme";
import { useReducedMotion, useScrollProgress } from "@/lib/motion";
import { getTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { Stage } from "./stage";

const DashboardOverview = dynamic(() => import("@/registry/recipes/dashboard-overview"));

const looks = ["shifu", "cobalt", "editorial", "console"].map(getTheme);
const last = looks.length - 1;
/** The next section rises over the end of this one, so the wipes are done by then. */
const EARLY = 1.55;
/** Scrolling spends this much of the time on each end, and the wipes share the middle. */
const START = 0.14;
const END = 0.9;

export function Themes({ title, children }: { title: string; children: React.ReactNode }) {
  const root = React.useRef<HTMLElement>(null);
  const scrolled = React.useRef(0);
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(0);

  /** 0 is the first theme alone, 1 the second, and so on. In between, both show. */
  const show = (at: number) => {
    root.current?.style.setProperty("--look", at.toFixed(4));
    setOn(Math.round(at));
  };
  const goTo = useScrollProgress(
    root,
    (raw) => {
      scrolled.current = raw;
      const p = Math.min(1, raw * EARLY);
      root.current?.style.setProperty("--rise", Math.min(1, p / START).toFixed(4));
      // Each theme gets a rest before the next wipe starts.
      const t = Math.min(1, Math.max(0, (p - START) / (END - START))) * last;
      const step = Math.min(last - 1, Math.floor(t));
      show(step + Math.min(1, Math.max(0, (t - step - 0.15) / 0.7)));
    },
    "contain",
    { speed: 14, rest: 0 },
  );

  return (
    // Coming back up with Tab, move clear of the section that covers this one.
    <section ref={root} onFocus={() => scrolled.current > 0.64 && goTo(0.6)} style={{ "--look": 0, "--rise": 0 } as React.CSSProperties} className="h-[400svh] motion-reduce:h-auto">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center gap-5 overflow-clip px-5 pt-18 pb-5 motion-reduce:static motion-reduce:h-auto motion-reduce:py-20 md:gap-7">
        <h2 className="display text-center text-[clamp(2rem,min(7vw,10svh),5rem)]! text-balance">{title}</h2>
        <div className="min-h-0 w-full max-w-5xl flex-1 perspective-[1400px] motion-reduce:flex-none md:max-h-[34rem]">
          <Stage className="h-full motion-reduce:h-[30rem]">
            <div
              role="img"
              aria-label={`A dashboard in the ${looks[on].name} theme`}
              style={{ transform: "rotateX(calc((1 - var(--rise)) * 38deg)) scale(calc(0.86 + var(--rise) * 0.14))" }}
              className="relative h-full origin-bottom overflow-clip border border-border motion-reduce:transform-none!"
            >
              {looks.map((theme, i) => (
                <div
                  key={theme.slug}
                  inert
                  style={{ clipPath: i ? `inset(0 0 0 clamp(0%, (${i} - var(--look)) * 100%, 100%))` : undefined }}
                  className="absolute inset-0"
                >
                  <ThemeScope theme={theme} className="h-full overflow-clip">
                    <DashboardOverview />
                  </ThemeScope>
                </div>
              ))}
              {/* The bright edge of each wipe. */}
              {looks.slice(1).map((theme, i) => (
                <div
                  key={theme.slug}
                  style={{ left: `calc((${i + 1} - var(--look)) * 100%)`, opacity: `clamp(0, min(var(--look) - ${i}, ${i + 1} - var(--look)) * 40, 1)` }}
                  className="absolute inset-y-0 w-0.5 bg-accent shadow-[0_0_28px_4px_var(--accent)]"
                />
              ))}
            </div>
          </Stage>
        </div>
        <div role="group" aria-label="Theme" className="flex flex-wrap justify-center gap-x-1">
          {looks.map((theme, i) => (
            <button
              key={theme.slug}
              type="button"
              aria-pressed={on === i}
              onClick={() => (reduced ? show(i) : goTo((START + (END - START) * (i / last)) / EARLY))}
              className={cn(
                "h-9 cursor-pointer px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                on === i ? "text-foreground underline decoration-accent decoration-2 underline-offset-8" : "text-muted hover:text-foreground",
              )}
            >
              {theme.name}
            </button>
          ))}
        </div>
        {children}
      </div>
    </section>
  );
}
