import * as React from "react";
import { ChevronDown, FileCode, ImageIcon, Search, SquareTerminal } from "lucide-react";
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
