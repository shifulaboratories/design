/**
 * ChapterHeader: an editorial section opener with a big chapter number, a kicker, a display headline with an optional emphasised phrase, a dek and a meta row.
 *
 * Use when: an agency, studio or long-form marketing page needs to open a chapter or case study with type rather than images.
 *
 * Usage:
 * ```tsx
 * <ChapterHeader
 *   number="02"
 *   kicker="Case study"
 *   title="We rebuilt intake for a"
 *   emphasis="twelve-lawyer firm"
 *   dek="Forms, routing and follow-ups in one place, live in three weeks."
 *   meta={["Legal", "Intake", "2026"]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function ChapterHeader({
  number,
  kicker,
  title,
  emphasis,
  dek,
  meta,
  align = "split",
  className,
}: {
  number?: string;
  kicker?: string;
  title: string;
  /** Appended to the title in italic, in the accent colour. */
  emphasis?: string;
  dek?: React.ReactNode;
  meta?: string[];
  /** `split` puts the number in its own column on wide screens; `stack` keeps everything in one column. */
  align?: "split" | "stack";
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mx-auto grid w-full max-w-6xl gap-x-12 gap-y-6 border-t border-foreground px-5 pb-12 pt-6 md:px-8",
        align === "split" && "md:grid-cols-[minmax(8rem,1fr)_4fr]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 md:flex-col md:justify-start md:gap-6">
        {kicker && <p className="label text-muted">{kicker}</p>}
        {number && (
          <p className="display text-6xl leading-none text-accent md:text-8xl" aria-hidden>
            {number}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-6">
        <h2 className="display text-balance text-5xl leading-[0.98] md:text-7xl">
          {title}
          {emphasis && (
            <>
              {" "}
              <em className="italic text-accent">{emphasis}</em>
            </>
          )}
        </h2>
        {dek && <p className="max-w-2xl text-lg leading-relaxed text-muted md:text-xl">{dek}</p>}
        {meta && meta.length > 0 && (
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4">
            {meta.map((m, i) => (
              <li key={m} className="label flex items-center gap-4 text-muted">
                {i > 0 && <span className="size-1 rounded-full bg-muted" aria-hidden />}
                {m}
              </li>
            ))}
          </ul>
        )}
      </div>
    </header>
  );
}
