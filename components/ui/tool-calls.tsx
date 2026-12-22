"use client";
/**
 * ToolCalls: what an AI agent is doing. Expandable chips for each edit, command, read and search,
 * plus ChangedFiles, a ThinkingIndicator with elapsed time and a collapsible ReasoningTrace of steps.
 *
 * Use when: a chat or agent product should show its work while it runs and after.
 *
 * Usage:
 * ```tsx
 * <ThinkingIndicator label="Reading your repo" />
 * <ReasoningTrace summary="Thought for 9 seconds" steps={[{ title: "Read the pricing page" }]} />
 * <ToolCalls calls={[{ kind: "run", title: "Run", command: "npm test", output: ["✓ 48 tests passed"] }]} />
 * ```
 */
import * as React from "react";
import { Check, ChevronDown, FileCode, ImageIcon, LoaderCircle, Search, SquareTerminal } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToolCall =
  | { kind: "edit"; title: string; file: string; added?: number; removed?: number; lines?: string[] }
  | { kind: "run"; title: string; command: string; output?: string[] }
  | { kind: "read"; title: string; file: string; note?: string }
  | { kind: "search"; title: string; query: string; note?: string };

const icons = { edit: FileCode, run: SquareTerminal, read: ImageIcon, search: Search };

function Body({ call }: { call: ToolCall }) {
  const lines =
    call.kind === "edit" ? call.lines : call.kind === "run" ? call.output : call.note ? [call.note] : undefined;
  if (!lines?.length) return null;
  return (
    <div className="mx-2 mb-2 overflow-x-auto rounded-[calc(var(--radius)-6px)] bg-surface-2 px-3 py-2 font-mono text-[11px] leading-5">
      {lines.map((l, i) => (
        <div
          key={i}
          className={cn(
            "whitespace-pre",
            l.startsWith("+") && "text-success",
            l.startsWith("-") && "text-danger",
            l.startsWith("✓") && "text-success",
            !/^[+\-✓]/.test(l) && "text-muted",
          )}
        >
          {l}
        </div>
      ))}
    </div>
  );
}

function Diff({ added, removed }: { added?: number; removed?: number }) {
  return (
    <span className="flex shrink-0 gap-1.5 font-mono text-[11px] tabular-nums">
      {added ? <span className="text-success">+{added}</span> : null}
      {removed ? <span className="text-danger">−{removed}</span> : null}
    </span>
  );
}

/** A run of an agent's tool calls, each a compact chip you can open. */
export function ToolCalls({
  summary,
  calls,
  className,
}: {
  summary?: string;
  calls: ToolCall[];
  className?: string;
}) {
  return (
    <div className={cn("flex w-full max-w-md flex-col gap-1.5 text-[13px]", className)}>
      {summary && <p className="mb-1 px-1 text-xs text-muted">{summary}</p>}
      {calls.map((call, i) => {
        const Icon = icons[call.kind];
        const target = call.kind === "edit" || call.kind === "read" ? call.file : call.kind === "run" ? call.command : call.query;
        return (
          <details key={i} className="group rounded-[calc(var(--radius)-4px)] bg-surface shadow-ui">
            <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-[inherit] px-2.5 py-2 transition-colors hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-[8px] bg-surface-2 text-muted">
                <Icon className="size-3.5" aria-hidden />
              </span>
              <span className="shrink-0 font-medium">{call.title}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted">{target}</span>
              {call.kind === "edit" && <Diff added={call.added} removed={call.removed} />}
              <ChevronDown className="size-3.5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden />
            </summary>
            <Body call={call} />
          </details>
        );
      })}
    </div>
  );
}

/** The files an agent changed, as a wrapping row of chips. */
export function ChangedFiles({
  files,
  max = 3,
  className,
}: {
  files: { file: string; added?: number; removed?: number }[];
  max?: number;
  className?: string;
}) {
  const shown = files.slice(0, max);
  const rest = files.length - shown.length;
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {shown.map((f) => (
        <span key={f.file} className="inline-flex h-7 items-center gap-2 rounded-pill bg-surface px-3 shadow-ui">
          <span className="font-mono text-[11px]">{f.file}</span>
          <Diff added={f.added} removed={f.removed} />
        </span>
      ))}
      {rest > 0 && <span className="inline-flex h-7 items-center rounded-pill bg-surface-2 px-3 text-[11px] text-muted">+{rest} more</span>}
    </div>
  );
}

/* ThinkingIndicator: a pixel-grid or dot loader with a shimmering label. */
const CSS = `
@keyframes sd-shimmer { from { background-position: 150% 0 } to { background-position: -50% 0 } }
@keyframes sd-cell { 0%, 100% { opacity: .18 } 50% { opacity: 1 } }
@keyframes sd-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: .35 } 40% { transform: translateY(-3px); opacity: 1 } }
.sd-shimmer {
  background: linear-gradient(90deg, var(--muted) 35%, var(--foreground) 50%, var(--muted) 65%) 0 0 / 250% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: sd-shimmer 2.2s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .sd-shimmer { animation: none; color: var(--muted); }
  .sd-anim { animation: none !important; opacity: 1 !important; }
}`;

/** Order the 3×3 cells light up in: a slow clockwise sweep round the centre. */
const SWEEP = [0, 1, 2, 7, 8, 3, 6, 5, 4];

function useElapsed(running: boolean) {
  const [ms, setMs] = React.useState(0);
  React.useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const id = window.setInterval(() => setMs(performance.now() - start), 100);
    return () => window.clearInterval(id);
  }, [running]);
  return ms;
}

export function ThinkingIndicator({
  label = "Thinking",
  variant = "grid",
  showTime = true,
  running = true,
  className,
}: {
  label?: string;
  variant?: "grid" | "dots";
  showTime?: boolean;
  running?: boolean;
  className?: string;
}) {
  const ms = useElapsed(running);
  return (
    <div role="status" aria-live="polite" className={cn("inline-flex items-center gap-2.5 text-[13px]", className)}>
      <style href="sd-thinking-indicator" precedence="default">
        {CSS}
      </style>
      {variant === "grid" ? (
        <span className="grid size-3.5 grid-cols-3 gap-[2px]" aria-hidden>
          {SWEEP.map((order, i) => (
            <span
              key={i}
              className="sd-anim rounded-[1px] bg-foreground"
              style={{ animation: running ? `sd-cell 1.35s ${order * 0.15}s ease-in-out infinite` : undefined, opacity: running ? undefined : 0.3 }}
            />
          ))}
        </span>
      ) : (
        <span className="flex items-center gap-[3px]" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="sd-anim size-1 rounded-full bg-foreground"
              style={{ animation: running ? `sd-bounce 1.1s ${i * 0.14}s ease-in-out infinite` : undefined }}
            />
          ))}
        </span>
      )}
      <span className={cn("font-medium", running ? "sd-shimmer" : "text-muted")}>{label}</span>
      {showTime && <span className="font-mono text-[11px] tabular-nums text-muted">{(ms / 1000).toFixed(1)}s</span>}
    </div>
  );
}

/* ReasoningTrace: a collapsible list of the steps an agent took. */
export type TraceStep = {
  title: string;
  /** Short result shown as a chip, like "6 sources". */
  meta?: string;
  /** Optional detail line under the title. */
  detail?: string;
  status?: "done" | "active" | "pending";
};

export function ReasoningTrace({
  summary,
  steps,
  defaultOpen = true,
  className,
}: {
  summary: string;
  steps: TraceStep[];
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details open={defaultOpen} className={cn("group w-full max-w-md text-[13px]", className)}>
      <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-control px-1 py-0.5 font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDown className="size-3.5 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ol className="relative mt-2 ml-[9px] flex flex-col gap-3 border-l border-border pl-5">
        {steps.map((s, i) => {
          const status = s.status ?? "done";
          return (
            <li key={i} className="relative">
              <span
                className={cn(
                  "absolute top-0.5 -left-[29px] flex size-[17px] items-center justify-center rounded-full bg-surface shadow-ui",
                  status === "pending" && "shadow-none ring-1 ring-border",
                )}
                aria-hidden
              >
                {status === "done" && <Check className="size-2.5 text-success" strokeWidth={3} />}
                {status === "active" && <LoaderCircle className="size-2.5 animate-spin text-accent motion-reduce:animate-none" strokeWidth={3} />}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn(status === "pending" ? "text-muted" : "text-foreground")}>{s.title}</span>
                {s.meta && (
                  <span className="rounded-pill bg-surface-2 px-2 py-px text-[11px] text-muted tabular-nums">{s.meta}</span>
                )}
              </div>
              {s.detail && <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
