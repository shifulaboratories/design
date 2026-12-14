"use client";
/**
 * SyncStatus: the health of data syncs between connected tools. One row per connection with
 * both app badges, the direction arrow, the object synced, record count, last sync and a status
 * chip; failed rows show the error and a fix link, and Sync now spins while it runs. Has loading,
 * empty and error states.
 *
 * Use when: a CRM, integration or ops dashboard needs to show which tools are connected, whether
 * data is flowing between them, and what to fix when it isn't.
 *
 * Usage:
 * ```tsx
 * <SyncStatus
 *   syncs={[
 *     { id: "s1", from: "Webflow", to: "HubSpot", object: "Form fills → Contacts", direction: "one-way", records: 1284, lastSync: "2 min ago", status: "healthy" },
 *     { id: "s2", from: "Stripe", to: "QuickBooks", object: "Invoices", direction: "two-way", records: 312, lastSync: "1 h ago", status: "error", error: "Token expired", fixHref: "/settings/stripe" },
 *   ]}
 *   onSync={(id) => api.sync(id)}
 * />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowLeftRight, ArrowRight, Cable, PauseCircle, RefreshCw, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type SyncHealth = "healthy" | "syncing" | "error" | "paused";
export type SyncStatusState = "ready" | "loading" | "empty" | "error";

export type SyncConnection = {
  id: string;
  from: string;
  to: string;
  /** What moves, like "Contacts" or "Paid invoices → Deals". */
  object: string;
  direction?: "one-way" | "two-way";
  records?: number;
  /** Pre-formatted, like "2 min ago". */
  lastSync?: string;
  status: SyncHealth;
  error?: string;
  fixHref?: string;
};

export type SyncStatusProps = {
  syncs?: SyncConnection[];
  title?: string;
  state?: SyncStatusState;
  error?: string;
  onRetry?: () => void;
  /** Start a sync now. The row shows "Syncing" until `syncs` changes. */
  onSync?: (id: string) => void;
  /** Shown in the empty state, e.g. a link to your integrations page. */
  connectHref?: string;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const NONE: SyncConnection[] = [];

const health: Record<SyncHealth, { label: string; chip: string; dot: string }> = {
  healthy: { label: "Healthy", chip: "bg-success/12 text-success", dot: "bg-success" },
  syncing: { label: "Syncing", chip: "bg-accent/12 text-accent", dot: "bg-accent animate-pulse motion-reduce:animate-none" },
  error: { label: "Failing", chip: "bg-danger/10 text-danger", dot: "bg-danger" },
  paused: { label: "Paused", chip: "bg-surface-2 text-muted", dot: "bg-muted" },
};

const tints = ["bg-accent/12 text-accent", "bg-success/12 text-success", "bg-warning/12 text-warning", "bg-danger/10 text-danger", "bg-foreground/8 text-foreground"];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
}

function AppBadge({ name }: { name: string }) {
  return (
    <span title={name} className={cn("flex size-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.7)] text-[11px] font-semibold", tintFor(name))}>
      {name.slice(0, 2)}
    </span>
  );
}

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

export function SyncStatus({
  syncs = NONE,
  title = "Connected tools",
  state = "ready",
  error = "We couldn't check your connections.",
  onRetry,
  onSync,
  connectHref,
  className,
}: SyncStatusProps) {
  const [pending, setPending] = React.useState<Set<string>>(new Set());
  const [source, setSource] = React.useState(syncs);
  if (source !== syncs) {
    setSource(syncs);
    setPending(new Set());
  }

  const wrap = cn("w-full rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);
  const card = "overflow-hidden rounded-ui border border-border bg-surface shadow-ui";

  if (state === "loading") {
    return (
      <div className={wrap} aria-busy>
        <span className="sr-only">Loading connections</span>
        <div className={card}>
          <div className="border-b border-border px-4 py-3">
            <Bone className="h-4 w-32" />
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
              <Bone className="size-8 rounded-[calc(var(--radius)*0.7)]" />
              <Bone className="size-3" />
              <Bone className="size-8 rounded-[calc(var(--radius)*0.7)]" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Bone className="h-3.5 w-1/2" />
                <Bone className="h-3 w-1/3" />
              </div>
              <Bone className="h-5 w-16 rounded-pill" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (state === "error" || state === "empty" || syncs.length === 0) {
    const isError = state === "error";
    return (
      <div className={wrap}>
        <div role={isError ? "alert" : undefined} className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
          <span className={cn("flex size-11 items-center justify-center rounded-full", isError ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}>
            {isError ? <AlertTriangle className="size-5" /> : <Cable className="size-5" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{isError ? "Couldn't check connections" : "Nothing connected yet"}</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">
              {isError ? error : "Connect your CRM, billing and forms so records stay in step without copy and paste."}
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
          {!isError && connectHref && (
            <a
              href={connectHref}
              className={cn("rounded-pill bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90", focus)}
            >
              Connect a tool
            </a>
          )}
        </div>
      </div>
    );
  }

  const failing = syncs.filter((s) => s.status === "error").length;

  return (
    <div className={wrap}>
      <div className={card}>
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <span className={cn("rounded-pill px-2 py-0.5 text-[11px] font-medium", failing ? "bg-danger/10 text-danger" : "bg-success/12 text-success")}>
            {failing ? `${failing} need${failing === 1 ? "s" : ""} attention` : "All syncing"}
          </span>
        </header>
        <ul>
          {syncs.map((s) => {
            const status: SyncHealth = pending.has(s.id) ? "syncing" : s.status;
            const meta = health[status];
            const Arrow = s.direction === "two-way" ? ArrowLeftRight : ArrowRight;
            return (
              <li key={s.id} className="border-b border-border px-4 py-3 last:border-b-0">
                <div className="flex items-center gap-3">
                  <span className="flex shrink-0 items-center gap-1.5" aria-label={`${s.from} ${s.direction === "two-way" ? "and" : "to"} ${s.to}`}>
                    <AppBadge name={s.from} />
                    <Arrow aria-hidden className="size-3.5 text-muted" />
                    <AppBadge name={s.to} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-foreground">{s.object}</span>
                    <span className="block truncate text-xs text-muted">
                      {[s.records !== undefined && `${s.records.toLocaleString()} records`, s.lastSync && `Synced ${s.lastSync}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className={cn("hidden shrink-0 items-center gap-1.5 rounded-pill px-2 py-0.5 text-[11px] font-medium sm:inline-flex", meta.chip)}>
                    <span aria-hidden className={cn("size-1.5 rounded-full", meta.dot)} />
                    {meta.label}
                  </span>
                  <span className="sr-only sm:hidden">{meta.label}</span>
                  {onSync && (
                    <button
                      type="button"
                      aria-label={`Sync ${s.object} now`}
                      disabled={status === "syncing" || status === "paused"}
                      onClick={() => {
                        setPending((p) => new Set(p).add(s.id));
                        onSync(s.id);
                      }}
                      className={cn("rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:opacity-40", focus)}
                    >
                      {status === "paused" ? (
                        <PauseCircle className="size-4" />
                      ) : (
                        <RefreshCw className={cn("size-4", status === "syncing" && "animate-spin motion-reduce:animate-none")} />
                      )}
                    </button>
                  )}
                </div>
                {s.status === "error" && s.error && !pending.has(s.id) && (
                  <p className="mt-2 flex items-center gap-2 rounded-[calc(var(--radius)*0.7)] bg-danger/5 px-3 py-1.5 text-xs text-danger sm:ml-[5.5rem]">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    <span className="min-w-0 flex-1">{s.error}</span>
                    {s.fixHref && (
                      <a href={s.fixHref} className={cn("shrink-0 font-medium underline underline-offset-2", focus)}>
                        Fix
                      </a>
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
