"use client";
/**
 * DealPipeline: an interactive sales pipeline. Drag deal cards between stages (or focus a card
 * and press ← / →), and every column's count, total and probability-weighted forecast updates.
 * A summary strip shows open pipeline, weighted forecast and won this period. Has loading,
 * empty and error states.
 *
 * Use when: a CRM needs a board people actually work in to move deals forward, as opposed to a
 * read-only picture of a pipeline (use pipeline-board for that).
 *
 * Usage:
 * ```tsx
 * <DealPipeline
 *   currency="USD"
 *   stages={[
 *     { id: "qualified", title: "Qualified", probability: 0.2 },
 *     { id: "proposal", title: "Proposal", probability: 0.5 },
 *     { id: "won", title: "Won", probability: 1, won: true },
 *   ]}
 *   deals={[{ id: "d1", name: "Website rebuild", company: "Northwind", amount: 18000, stageId: "qualified", owner: "Ana Ruiz" }]}
 *   onMove={(dealId, stageId) => api.updateDeal(dealId, { stageId })}
 * />
 * ```
 */
import * as React from "react";
import { AlertTriangle, Check, GripVertical, Inbox, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";


export type DealPipelineState = "ready" | "loading" | "empty" | "error";

export type DealStage = {
  id: string;
  title: string;
  /** 0 to 1. Used for the weighted forecast. */
  probability: number;
  /** Marks the closed-won column: green totals, counted as won. */
  won?: boolean;
};

export type Deal = {
  id: string;
  name: string;
  company?: string;
  /** Raw number; formatted with `currency`. */
  amount: number;
  stageId: string;
  owner?: string;
  /** Pre-formatted close date, like "Mar 14". */
  closeDate?: string;
  /** Days in the current stage. */
  age?: number;
};

export type DealPipelineProps = {
  stages: DealStage[];
  deals?: Deal[];
  currency?: string;
  locale?: string;
  /** Age in days after which a card is flagged as stalled. */
  stalledAfter?: number;
  state?: DealPipelineState;
  error?: string;
  onRetry?: () => void;
  /** Called after a deal changes stage. The board updates itself either way. */
  onMove?: (dealId: string, stageId: string) => void;
  onOpen?: (deal: Deal) => void;
  className?: string;
};

const NO_DEALS: Deal[] = [];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

export function DealPipeline({
  stages,
  deals: initialDeals = NO_DEALS,
  currency = "USD",
  locale = "en-US",
  stalledAfter = 21,
  state = "ready",
  error = "The pipeline didn't load.",
  onRetry,
  onMove,
  onOpen,
  className,
}: DealPipelineProps) {
  const [deals, setDeals] = React.useState(initialDeals);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<string | null>(null);
  const [announce, setAnnounce] = React.useState("");
  const cardRefs = React.useRef(new Map<string, HTMLDivElement>());
  const hintId = React.useId();

  // Reset local order when the parent passes a new deals array.
  const [source, setSource] = React.useState(initialDeals);
  if (source !== initialDeals) {
    setSource(initialDeals);
    setDeals(initialDeals);
  }

  const fmtFull = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }),
    [locale, currency],
  );
  // Hand-rolled compact form ("$18.4K"): Intl's compact notation differs between Node and
  // browsers, which breaks hydration.
  const fmt = React.useMemo(() => {
    const short = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 1 });
    return {
      format(n: number) {
        const a = Math.abs(n);
        if (a >= 1e6) return `${short.format(n / 1e6)}M`;
        if (a >= 1e3) return `${short.format(n / 1e3)}K`;
        return fmtFull.format(n);
      },
    };
  }, [locale, currency, fmtFull]);

  function move(dealId: string, stageId: string) {
    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stageId === stageId) return;
    setDeals((ds) => ds.map((d) => (d.id === dealId ? { ...d, stageId, age: 0 } : d)));
    const stage = stages.find((s) => s.id === stageId);
    setAnnounce(`${deal.name} moved to ${stage?.title ?? stageId}`);
    onMove?.(dealId, stageId);
  }

  function onKey(e: React.KeyboardEvent, deal: Deal) {
    const i = stages.findIndex((s) => s.id === deal.stageId);
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) {
      if (e.key === "Enter" && onOpen) onOpen(deal);
      return;
    }
    const next = stages[i + dir];
    if (!next) return;
    e.preventDefault();
    move(deal.id, next.id);
    requestAnimationFrame(() => cardRefs.current.get(deal.id)?.focus());
  }

  const wrap = cn("w-full rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);

  if (state === "loading") {
    return (
      <div className={wrap} aria-busy>
        <span className="sr-only">Loading pipeline</span>
        <div className="flex gap-1.5 overflow-hidden rounded-ui border border-border bg-surface p-1.5 shadow-ui">
          {Array.from({ length: Math.max(3, Math.min(stages.length, 5)) }).map((_, i) => (
            <div key={i} className="flex w-52 shrink-0 flex-col gap-1.5 p-1.5 lg:w-auto lg:flex-1">
              <Bone className="h-3.5 w-20" />
              <Bone className="mb-1 h-4 w-14" />
              {Array.from({ length: 3 - (i % 2) }).map((_, j) => (
                <Bone key={j} className="h-[68px] w-full rounded-[calc(var(--radius)*0.7)]" />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (state === "error" || state === "empty") {
    const isError = state === "error";
    return (
      <div className={wrap}>
        <div
          role={isError ? "alert" : undefined}
          className="flex flex-col items-center gap-3 rounded-ui border border-border bg-surface px-6 py-14 text-center shadow-ui"
        >
          <span className={cn("flex size-11 items-center justify-center rounded-full", isError ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}>
            {isError ? <AlertTriangle className="size-5" /> : <Inbox className="size-5" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{isError ? "Pipeline didn't load" : "No deals yet"}</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">
              {isError ? error : "Deals you create or import will show up here, sorted into stages."}
            </p>
          </div>
          {isError && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2", focus)}
            >
              <RotateCw className="size-3.5" /> Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const open = deals.filter((d) => !stages.find((s) => s.id === d.stageId)?.won);
  const openTotal = open.reduce((a, d) => a + d.amount, 0);
  const weighted = open.reduce((a, d) => a + d.amount * (stages.find((s) => s.id === d.stageId)?.probability ?? 0), 0);
  const wonTotal = deals.filter((d) => stages.find((s) => s.id === d.stageId)?.won).reduce((a, d) => a + d.amount, 0);

  return (
    <div className={wrap}>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <p id={hintId} className="sr-only">
        Drag to another stage, or press the left or right arrow key to move this deal.
      </p>
      <dl className="grid grid-cols-3 gap-1.5 pb-1.5">
        {[
          { label: "Open pipeline", value: fmt.format(openTotal), sub: `${open.length} deals` },
          { label: "Weighted forecast", value: fmt.format(weighted), sub: "by stage probability" },
          { label: "Won", value: fmt.format(wonTotal), sub: "this period", tone: "text-success" },
        ].map((s) => (
          <div key={s.label} className="rounded-ui border border-border bg-surface px-3 py-2.5 shadow-ui">
            <dt className="truncate text-[11px] font-medium text-muted">{s.label}</dt>
            <dd className={cn("text-lg font-semibold tabular-nums leading-tight", s.tone ?? "text-foreground")}>{s.value}</dd>
            <dd className="truncate text-[11px] text-muted">{s.sub}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-ui border border-border bg-surface shadow-ui">
        <div
          className="flex min-w-max gap-1.5 p-1.5 lg:grid lg:min-w-0"
          style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}
        >
          {stages.map((stage) => {
            const items = deals.filter((d) => d.stageId === stage.id);
            const total = items.reduce((a, d) => a + d.amount, 0);
            const isOver = over === stage.id && dragging !== null;
            return (
              <section
                key={stage.id}
                aria-label={`${stage.title}, ${items.length} deals`}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (over !== stage.id) setOver(stage.id);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain") || dragging;
                  if (id) move(id, stage.id);
                  setOver(null);
                  setDragging(null);
                }}
                className={cn(
                  "flex w-52 shrink-0 flex-col gap-1.5 rounded-[calc(var(--radius)*0.7)] p-1 transition-colors lg:w-auto",
                  isOver && "bg-accent/8 ring-1 ring-accent/40",
                )}
              >
                <header className="px-1.5 pt-1 pb-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="truncate text-xs font-medium text-muted">{stage.title}</h4>
                    <span className="text-[11px] tabular-nums text-muted">
                      {items.length} · {Math.round(stage.probability * 100)}%
                    </span>
                  </div>
                  <p className={cn("text-[13px] font-semibold tabular-nums", stage.won ? "text-success" : "text-foreground")}>{fmt.format(total)}</p>
                </header>
                <ul className="flex min-h-16 flex-col gap-1.5">
                  {items.map((d) => {
                    const stalled = !stage.won && d.age !== undefined && d.age > stalledAfter;
                    return (
                      <li key={d.id}>
                        <div
                          ref={(el) => {
                            if (el) cardRefs.current.set(d.id, el);
                            else cardRefs.current.delete(d.id);
                          }}
                          role="button"
                          tabIndex={0}
                          draggable
                          aria-roledescription="Draggable deal"
                          aria-describedby={hintId}
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", d.id);
                            e.dataTransfer.effectAllowed = "move";
                            setDragging(d.id);
                          }}
                          onDragEnd={() => {
                            setDragging(null);
                            setOver(null);
                          }}
                          onKeyDown={(e) => onKey(e, d)}
                          onClick={() => onOpen?.(d)}
                          className={cn(
                            "group flex cursor-grab flex-col gap-2 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface p-2.5 shadow-ui transition-[box-shadow,opacity,transform] duration-150 hover:-translate-y-px hover:shadow-md active:cursor-grabbing motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                            dragging === d.id && "opacity-40",
                            focus,
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0">
                              <span className="block truncate text-[13px] font-medium leading-tight text-foreground">{d.name}</span>
                              {d.company && <span className="block truncate text-xs text-muted">{d.company}</span>}
                            </span>
                            <GripVertical aria-hidden className="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={cn("text-[13px] font-semibold tabular-nums", stage.won ? "text-success" : "text-foreground")}>
                              {fmtFull.format(d.amount)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              {stalled ? (
                                <span className="rounded-md bg-warning/12 px-1.5 py-0.5 text-[10px] font-medium text-warning">Stalled {d.age}d</span>
                              ) : (
                                d.closeDate && <span className="text-[11px] text-muted">{d.closeDate}</span>
                              )}
                              {d.owner && (
                                <span
                                  title={d.owner}
                                  aria-label={`Owner ${d.owner}`}
                                  className="flex size-5 items-center justify-center rounded-full bg-accent/12 text-[9px] font-semibold text-accent"
                                >
                                  {initials(d.owner)}
                                </span>
                              )}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                  {items.length === 0 && (
                    <li className="rounded-[calc(var(--radius)*0.7)] border border-dashed border-border px-2 py-4 text-center text-[11px] text-muted">Drop a deal here</li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/*
 * PipelineBoard: stage columns with counts and money totals, holding compact record cards with age chips or a done check.
 *
 * Use when: you need to show deals, jobs, cases or orders moving through stages, with how long each has been waiting.
 *
 * Usage:
 * ```tsx
 * <PipelineBoard
 *   lateAfter={30}
 *   columns={[
 *     { title: "Site survey", count: 41, total: "$612K", items: [{ name: "Okafor", amount: "$18,400", age: 4 }] },
 *     { title: "Installed", count: 12, total: "$240K", tone: "success", items: [{ name: "Lindqvist", amount: "$22,100", done: true }] },
 *   ]}
 * />
 * ```
 */
export type PipelineItem = {
  name: string;
  amount?: string;
  /** Days in this stage; shown as a "12d" chip. */
  age?: number;
  /** Shows a check instead of the age chip. */
  done?: boolean;
  href?: string;
};

export type PipelineColumn = {
  title: string;
  count?: number;
  /** Money total for the column, pre-formatted. */
  total?: string;
  /** "success" for a won/closed column: green total and amounts. */
  tone?: "default" | "success" | "accent";
  items: PipelineItem[];
};

export type PipelineBoardProps = {
  columns: PipelineColumn[];
  /** Age in days after which the chip turns warning-tinted. */
  lateAfter?: number;
  /** Highlights one column title (e.g. the stage in focus). */
  activeColumn?: number;
  /** Shown in a dashed slot when a stage has no items. */
  emptyText?: string;
  className?: string;
};

const tints = [
  // Initials stay text-foreground: tone-coloured 10px text on its own tint fails AA in bright themes.
  "bg-accent/15",
  "bg-success/15",
  "bg-warning/15",
  "bg-danger/12",
  "bg-foreground/8",
];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
}

const totalTone = { default: "text-foreground", success: "text-success", accent: "text-accent" };

function ItemCard({ item, lateAfter, tone }: { item: PipelineItem; lateAfter: number; tone: PipelineColumn["tone"] }) {
  const late = item.age !== undefined && item.age > lateAfter;
  const body = (
    <>
      <span
        aria-hidden
        className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-foreground", tintFor(item.name))}
      >
        {initials(item.name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium leading-tight text-foreground">{item.name}</span>
        {item.amount && (
          <span className={cn("block truncate text-xs leading-tight tabular-nums", tone === "success" ? "text-success" : "text-muted")}>
            {item.amount}
          </span>
        )}
      </span>
      {item.done ? (
        <Check className="size-4 shrink-0 text-success" strokeWidth={2.5} aria-label="Done" />
      ) : (
        item.age !== undefined && (
          <span
            className={cn(
              "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
              late ? "bg-warning/12 text-warning" : "bg-surface-2 text-muted",
            )}
            aria-label={`${item.age} days${late ? ", overdue" : ""}`}
          >
            {item.age}d
          </span>
        )
      )}
    </>
  );
  const cls = "flex items-center gap-2.5 rounded-control border border-border bg-surface px-2.5 py-2 shadow-ui";
  return item.href ? (
    <a href={item.href} className={cn(cls, "transition-colors hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-accent")}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function PipelineBoard({ columns, lateAfter = 30, activeColumn, emptyText = "Nothing in this stage", className }: PipelineBoardProps) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className)}>
      <div className="flex min-w-max gap-1.5 rounded-ui border border-border bg-surface p-1.5 shadow-ui lg:grid lg:min-w-0" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {columns.map((col, i) => (
          <section key={col.title} aria-label={col.title} className="flex w-44 shrink-0 flex-col gap-1.5 lg:w-auto">
            <header className="px-2 pt-1.5 pb-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className={cn("truncate text-xs", i === activeColumn ? "font-semibold text-foreground" : "font-medium text-muted")}>
                  {col.title}
                </h3>
                {col.count !== undefined && <span className="text-xs text-muted tabular-nums">{col.count}</span>}
              </div>
              {col.total && (
                <p className={cn("text-[13px] font-semibold tabular-nums", totalTone[col.tone ?? "default"])}>{col.total}</p>
              )}
            </header>
            <ul className="flex flex-col gap-1.5">
              {col.items.length === 0 && (
                <li className="rounded-ui border border-dashed border-border px-2 py-4 text-center text-[11px] text-muted">{emptyText}</li>
              )}
              {col.items.map((item, j) => (
                <li key={j}>
                  <ItemCard item={item} lateAfter={lateAfter} tone={col.tone} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
