import * as React from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "@/components/site/eyebrow";

export type Feature = { icon?: React.ReactNode; title: string; description: string };

/** A hairline grid of features. Cells share borders, so it reads as one object. */
export function FeatureGrid({
  eyebrow,
  title,
  features,
  columns = 3,
  className,
}: {
  eyebrow?: string;
  title?: string;
  features: Feature[];
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const cols = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" }[columns];
  return (
    <section className={cn("mx-auto max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title) && (
        <div className="mb-10 flex flex-col gap-4">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          {title && <h2 className="display max-w-2xl text-3xl md:text-5xl">{title}</h2>}
        </div>
      )}
      <div className={cn("grid gap-px overflow-hidden rounded-ui border border-border bg-border", cols)}>
        {features.map((f) => (
          <div key={f.title} className="flex flex-col gap-3 bg-background p-6 transition-colors hover:bg-surface">
            {f.icon && <span className="text-accent [&_svg]:size-5">{f.icon}</span>}
            <h3 className="text-base font-medium">{f.title}</h3>
            <p className="text-sm leading-relaxed text-muted">{f.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
