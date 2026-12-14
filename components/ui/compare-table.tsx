/**
 * CompareTable: a "the old way vs with us" comparison, one row per task.
 * The new column sits raised as white cards in a grey tray; on mobile each row stacks.
 *
 * Use when: a landing page should show concretely what changes for the buyer, task by task, versus their current tools.
 *
 * Usage:
 *   <CompareTable
 *     title="Same work."
 *     titleMuted="A fraction of the time."
 *     rows={[{ task: "Book a carrier", before: "Six phone calls", after: "One click, 40 seconds" }]}
 *   />
 */
import * as React from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type CompareRow = {
  task: string;
  /** The old way; shown muted with an X. */
  before: string;
  /** The new way; shown emphasised with a check. */
  after: string;
};

export type CompareTableProps = {
  eyebrow?: string;
  title?: string;
  titleMuted?: string;
  description?: string;
  rows: CompareRow[];
  taskLabel?: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
};

export function CompareTable({
  eyebrow,
  title,
  titleMuted,
  description,
  rows,
  taskLabel = "Task",
  beforeLabel = "The old way",
  afterLabel = "With us",
  className,
}: CompareTableProps) {
  return (
    <section className={cn("mx-auto w-full max-w-5xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="label text-muted">{eyebrow}</p>}
          {(title || titleMuted) && (
            <h2 className="display text-3xl leading-[1.05] text-balance md:text-5xl">
              {title}
              {titleMuted && <span className="block text-muted">{titleMuted}</span>}
            </h2>
          )}
          {description && <p className="max-w-xl text-[15px] leading-relaxed text-muted">{description}</p>}
        </div>
      )}

      <div role="table" aria-label={`${beforeLabel} compared with ${afterLabel}`} className="relative">
        {/* Grey tray behind the "after" column on wide screens. */}
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 hidden w-[calc((100%-0.75rem*2)*0.4+0.375rem)] rounded-[calc(var(--radius)+6px)] bg-surface-2 md:block"
        />
        <div role="rowgroup" className="relative hidden md:block">
          <div role="row" className="grid grid-cols-[3fr_3fr_4fr] gap-3 px-0 pt-3 pb-2">
            <span role="columnheader" className="label px-4 text-muted">{taskLabel}</span>
            <span role="columnheader" className="label px-4 text-muted">{beforeLabel}</span>
            <span role="columnheader" className="label px-5 font-semibold text-foreground">{afterLabel}</span>
          </div>
        </div>
        <div role="rowgroup" className="relative flex flex-col gap-3 md:gap-1.5 md:pb-1.5">
          {rows.map((r) => (
            <div
              role="row"
              key={r.task}
              className="grid grid-cols-1 gap-2 rounded-ui bg-surface-2 p-1.5 md:grid-cols-[3fr_3fr_4fr] md:items-center md:gap-3 md:rounded-none md:bg-transparent md:p-0"
            >
              <span role="rowheader" className="px-2.5 pt-1.5 text-[14px] font-semibold md:px-4 md:pt-0">
                {r.task}
              </span>
              <span role="cell" className="flex items-start gap-2.5 px-2.5 text-[13px] text-muted md:px-4">
                <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-md bg-danger/10 text-danger">
                  <X className="size-3" strokeWidth={2.5} aria-hidden />
                </span>
                <span className="line-through decoration-muted/40">
                  <span className="sr-only">{beforeLabel}: </span>
                  {r.before}
                </span>
              </span>
              <span
                role="cell"
                className="flex items-start gap-2.5 rounded-ui border border-border bg-surface px-3.5 py-3 text-[13px] font-medium shadow-ui md:mr-1.5"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Check className="size-3" strokeWidth={3} aria-hidden />
                </span>
                <span>
                  <span className="sr-only">{afterLabel}: </span>
                  {r.after}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
