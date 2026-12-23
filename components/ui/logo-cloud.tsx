/**
 * LogoCloud: client or partner names on an edge-faded strip that drifts and pauses on hover.
 * LogoWall shows the same logos standing still in a grid, with captions, links and a headline stat.
 *
 * Use when: showing who you work with. Use the strip under a hero, and LogoWall when people
 * should be able to read every name at once.
 *
 * Usage:
 * ```tsx
 * <LogoCloud label="Trusted by" items={["Northside", "Brightpath", "Kitefield"]} />
 * <LogoWall title="Clients" logos={[{ name: "Northside", caption: "Trades", href: "/work/northside" }]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

/** An endless, edge-faded marquee of names or logos. Pauses on hover. */
export function LogoCloud({
  label,
  items,
  speed = 40,
  className,
}: {
  label?: string;
  items: React.ReactNode[];
  /** Seconds per loop. */
  speed?: number;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-6 py-12", className)}>
      <style>{`@keyframes sd-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){.sd-marquee{animation:none!important;flex-wrap:wrap;justify-content:center;width:auto}.sd-marquee>[aria-hidden=true]{display:none}}`}</style>
      {label && <p className="label text-center text-muted">{label}</p>}
      <div className="group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <div
          className="sd-marquee flex w-max gap-14 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
          style={{ animation: `sd-marquee ${speed}s linear infinite` }}
        >
          {[...items, ...items].map((item, i) => (
            <div
              key={i}
              aria-hidden={i >= items.length}
              className="display flex shrink-0 items-center text-2xl text-muted transition-colors hover:text-foreground"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export type WallLogo = {
  name: string;
  /** An <img> or <svg>. Without one, the name is set in the display font. */
  logo?: React.ReactNode;
  href?: string;
  /** Small caption under the logo, like an industry. */
  caption?: string;
};

export type LogoWallProps = {
  eyebrow?: string;
  title?: string;
  stat?: { value: string; label: string };
  logos: WallLogo[];
  /** Columns on large screens. */
  columns?: 3 | 4 | 5 | 6;
  className?: string;
};

const colClass = { 3: "", 4: "@3xl:grid-cols-4", 5: "@4xl:grid-cols-5", 6: "@5xl:grid-cols-6" } as const;

export function LogoWall({ eyebrow, title, stat, logos, columns = 4, className }: LogoWallProps) {
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-(--space-section)", className)}>
      {(eyebrow || title || stat) && (
        <div className="mb-8 flex flex-col gap-6 @2xl:flex-row @2xl:items-end @2xl:justify-between">
          <div className="flex max-w-xl flex-col gap-3">
            {eyebrow && <p className="label text-muted">{eyebrow}</p>}
            {title && <h2 className="display text-(length:--type-heading) leading-[1.1] text-balance">{title}</h2>}
          </div>
          {stat && (
            <p className="flex items-baseline gap-2 @2xl:flex-col @2xl:items-end @2xl:gap-0">
              <span className="display text-(length:--type-title) tabular-nums">{stat.value}</span>
              <span className="text-sm text-muted">{stat.label}</span>
            </p>
          )}
        </div>
      )}
      <ul
        className={cn(
          "grid grid-cols-1 gap-px @3xs:grid-cols-2 overflow-hidden rounded-ui border border-border bg-border @xl:grid-cols-3",
          colClass[columns],
        )}
      >
        {logos.map((l) => {
          const body = (
            <>
              <span className="flex h-10 items-center justify-center text-muted grayscale transition-[color,filter] duration-200 group-hover:text-foreground group-hover:grayscale-0 [&_img]:max-h-8 [&_svg]:max-h-8">
                {l.logo ?? <span className="display text-xl">{l.name}</span>}
              </span>
              {l.caption && <span className="text-[11px] text-muted">{l.caption}</span>}
            </>
          );
          const cell = "group flex h-28 flex-col items-center justify-center gap-1.5 bg-surface px-4 transition-colors hover:bg-surface-2/60";
          return (
            <li key={l.name}>
              {l.href ? (
                <a href={l.href} aria-label={l.logo ? [l.name, l.caption].filter(Boolean).join(" ") : undefined} className={cn(cell, "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent")}>
                  {body}
                </a>
              ) : (
                <div className={cell} title={l.name}>
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
