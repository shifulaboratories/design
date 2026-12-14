/**
 * LogoWall: a still grid of client or partner logos in hairline cells, with an optional headline stat.
 * Logos sit muted and come to full colour on hover; each can link to its case study.
 *
 * Use when: showing everyone you've worked with or integrate with, all at once and readable.
 * For a moving strip under a hero, use LogoCloud instead.
 *
 * Usage:
 *   <LogoWall
 *     title="Trusted by teams who'd rather not do it by hand"
 *     stat={{ value: "40+", label: "businesses automated" }}
 *     logos={[{ name: "Acme", logo: <AcmeSvg />, href: "/work/acme" }, { name: "Northwind" }]}
 *   />
 */
import * as React from "react";
import { cn } from "@/lib/utils";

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

const colClass = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" } as const;

export function LogoWall({ eyebrow, title, stat, logos, columns = 4, className }: LogoWallProps) {
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || stat) && (
        <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-xl flex-col gap-3">
            {eyebrow && <p className="label text-muted">{eyebrow}</p>}
            {title && <h2 className="display text-2xl leading-[1.1] text-balance md:text-4xl">{title}</h2>}
          </div>
          {stat && (
            <p className="flex items-baseline gap-2 md:flex-col md:items-end md:gap-0">
              <span className="display text-4xl tabular-nums md:text-5xl">{stat.value}</span>
              <span className="text-sm text-muted">{stat.label}</span>
            </p>
          )}
        </div>
      )}
      <ul
        className={cn(
          "grid grid-cols-2 gap-px overflow-hidden rounded-ui border border-border bg-border sm:grid-cols-3",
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
