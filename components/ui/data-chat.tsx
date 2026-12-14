"use client";
/**
 * DataChat: a "chat with your data" panel. Answers can carry a small result table, a bar chart and
 * the query that produced them (folded away), plus follow-up suggestions and an input.
 *
 * Use when: a product lets people ask plain-English questions of their CRM, spreadsheet or database and see the numbers.
 * For answers drawn from documents with citations, use CitedAnswer instead.
 *
 * Usage:
 *   <DataChat
 *     sources={["HubSpot", "Stripe"]}
 *     messages={[
 *       { role: "user", text: "Which reps closed the most last month?" },
 *       { role: "assistant", text: "Priya led with 14 deals.", chart: [{ label: "Priya", value: 14 }], query: "select ..." },
 *     ]}
 *     suggestions={["Compare with Q3"]}
 *     onAsk={(q) => send(q)}
 *   />
 */
import * as React from "react";
import { ArrowUp, ChevronRight, Database, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type DataTableResult = { columns: string[]; rows: (string | number)[][] };

export type DataChatMessage =
  | { role: "user"; text: string }
  | {
      role: "assistant";
      text: string;
      table?: DataTableResult;
      chart?: { label: string; value: number }[];
      /** Put before each chart value, like "$". */
      prefix?: string;
      /** Put after each chart value, like "%". */
      unit?: string;
      /** The SQL or API call behind the answer, shown folded. */
      query?: string;
      /** Small line under the answer, like "From 1,204 rows · 2s". */
      meta?: string;
    };

export type DataChatProps = {
  title?: string;
  sources?: string[];
  messages: DataChatMessage[];
  suggestions?: string[];
  placeholder?: string;
  onAsk?: (question: string) => void;
  className?: string;
};

function Bars({ data, prefix = "", unit = "" }: { data: { label: string; value: number }[]; prefix?: string; unit?: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Chart">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2 text-xs">
          <span className="truncate text-muted">{d.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-surface-2">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${(d.value / max) * 100}%` }} />
          </span>
          <span className="w-14 text-right font-medium tabular-nums">
            {prefix}
            {d.value.toLocaleString("en-US")}
            {unit}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ResultTable({ table }: { table: DataTableResult }) {
  return (
    <div className="overflow-x-auto rounded-[calc(var(--radius)*0.7)] border border-border">
      <table className="w-full text-xs">
        <thead className="bg-surface-2/70 text-muted">
          <tr>
            {table.columns.map((c, i) => (
              <th key={c} className={cn("px-3 py-2 font-medium", i === 0 ? "text-left" : "text-right")}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i} className="border-t border-border">
              {r.map((v, j) => (
                <td key={j} className={cn("px-3 py-2", j === 0 ? "text-left" : "text-right tabular-nums")}>
                  {typeof v === "number" ? v.toLocaleString("en-US") : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DataChat({
  title = "Ask your data",
  sources = [],
  messages,
  suggestions = [],
  placeholder = "Ask a question about your numbers…",
  onAsk,
  className,
}: DataChatProps) {
  const [draft, setDraft] = React.useState("");
  const ask = (q: string) => {
    const v = q.trim();
    if (!v) return;
    onAsk?.(v);
    setDraft("");
  };

  return (
    <div className={cn("flex w-full max-w-xl flex-col overflow-hidden rounded-ui bg-surface text-[13px] shadow-ui", className)}>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Sparkles className="size-4 text-accent" aria-hidden />
        <span className="font-semibold">{title}</span>
        {sources.length > 0 && (
          <ul className="ml-auto flex items-center gap-1" aria-label="Connected sources">
            {sources.map((s) => (
              <li key={s} className="inline-flex items-center gap-1 rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                <Database className="size-3" aria-hidden />
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-4 p-4" role="log" aria-live="polite">
        {messages.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="ml-auto max-w-[80%] rounded-ui rounded-br-md bg-primary px-3.5 py-2 text-primary-foreground">
              {m.text}
            </p>
          ) : (
            <div key={i} className="flex flex-col gap-3">
              <p className="leading-relaxed">{m.text}</p>
              {m.chart && m.chart.length > 0 && <Bars data={m.chart} prefix={m.prefix} unit={m.unit} />}
              {m.table && <ResultTable table={m.table} />}
              {(m.query || m.meta) && (
                <div className="flex flex-col gap-1.5">
                  {m.query && (
                    <details className="group">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
                        <ChevronRight className="size-3 transition-transform group-open:rotate-90" aria-hidden />
                        Query used
                      </summary>
                      <pre className="mt-2 overflow-x-auto rounded-[calc(var(--radius)*0.7)] bg-surface-2 p-3 font-mono text-[11px] leading-relaxed">{m.query}</pre>
                    </details>
                  )}
                  {m.meta && <p className="text-[11px] text-muted">{m.meta}</p>}
                </div>
              )}
            </div>
          ),
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-3">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-pill border border-border px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
        className="m-3 mt-0 flex items-center gap-2 rounded-control bg-surface-2 py-1.5 pr-1.5 pl-3.5"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label="Question"
          className="min-w-0 flex-1 bg-transparent py-1 outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          aria-label="Ask"
          disabled={!draft.trim()}
          className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-30"
        >
          <ArrowUp className="size-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}
