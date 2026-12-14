import * as React from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "@/components/ui/eyebrow";

export type Step = { title: string; description: string };

/**
 * Numbered steps that climb, one rung per column. Good for "how it works".
 */
export function Steps({
  eyebrow,
  title,
  description,
  steps,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  steps: Step[];
  className?: string;
}) {
  return (
    <section className={cn("mx-auto max-w-6xl px-5 py-20", className)}>
      <div className="mb-12 grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h2 className="display text-3xl md:text-5xl">{title}</h2>
        </div>
        {description && <p className="self-end text-base leading-relaxed text-muted">{description}</p>}
      </div>
      <ol className="grid gap-4 md:grid-cols-3 md:items-end">
        {steps.map((s, i) => (
          <li
            key={s.title}
            className="flex flex-col gap-4 rounded-ui border border-border bg-surface p-6 shadow-ui"
            style={{ minHeight: `${200 + i * 48}px` }}
          >
            <span className="display text-5xl text-accent">{String(i + 1).padStart(2, "0")}</span>
            <div className="mt-auto flex flex-col gap-2">
              <h3 className="text-lg font-medium">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{s.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
