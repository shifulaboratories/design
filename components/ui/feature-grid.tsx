/**
 * FeatureGrid: a section heading over a grid of features. `layout="grid"` is a hairline grid with
 * icons; `layout="bento"` is mixed-size cards that can each show a small preview.
 *
 * Use when: a landing page lists three to nine features or services. Pick bento when you have
 * small visuals to show.
 *
 * Usage:
 * ```tsx
 * <FeatureGrid
 *   title="Everything in one place."
 *   features={[{ icon: <Globe />, title: "Websites", description: "Fast sites you can edit." }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type Feature = {
  icon?: React.ReactNode;
  title: string;
  description: string;
  /** Bento only: a small preview above the title. */
  visual?: React.ReactNode;
  /** Bento only: columns to span on large screens. */
  span?: 1 | 2;
};

export type FeatureGridProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  features: Feature[];
  layout?: "grid" | "bento";
  /** Columns on large screens. Bento is always three. */
  columns?: 2 | 3 | 4;
  className?: string;
};

export function FeatureGrid({ eyebrow, title, description, features, layout = "grid", columns = 3, className }: FeatureGridProps) {
  const cols = { 2: "@xl:grid-cols-2", 3: "@3xl:grid-cols-3", 4: "@md:grid-cols-2 @4xl:grid-cols-4" }[columns];
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-(--space-section)", className)}>
      {(eyebrow || title || description) && (
        <div className="mb-10 flex max-w-2xl flex-col gap-4">
          {eyebrow && <p className="label text-muted">{eyebrow}</p>}
          {title && <h2 className="display text-(length:--type-title) text-balance">{title}</h2>}
          {description && <p className="max-w-xl text-base leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      {layout === "bento" ? (
        <ul className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-flow-dense @4xl:grid-cols-3">
          {features.map((f) => (
            <li
              key={f.title}
              className={cn("flex flex-col gap-3 rounded-ui border border-border bg-surface p-2 shadow-ui", f.span === 2 && "@lg:col-span-2")}
            >
              {f.visual && (
                <div className="flex min-h-40 flex-1 items-center justify-center overflow-hidden rounded-[calc(var(--radius)*0.7)] bg-surface-2 p-4">
                  {f.visual}
                </div>
              )}
              <div className="flex flex-col gap-1 px-3 pt-1 pb-3">
                {f.icon && <span className="mb-1 text-accent [&_svg]:size-5">{f.icon}</span>}
                <h3 className="text-base font-medium">{f.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{f.description}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className={cn("grid grid-cols-1 gap-px overflow-hidden rounded-ui border border-border bg-border", cols)}>
          {features.map((f) => (
            <div key={f.title} className="flex flex-col gap-3 bg-background p-5 @3xl:p-6 transition-colors hover:bg-surface">
              {f.icon && <span className="text-accent [&_svg]:size-5">{f.icon}</span>}
              <h3 className="text-base font-medium">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{f.description}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
