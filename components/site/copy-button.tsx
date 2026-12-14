"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label, className }: { value: string; label?: string; className?: string }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 1500);
      }}
      className={cn(
        "label inline-flex h-8 items-center gap-2 border border-border px-3 text-muted transition-colors hover:border-foreground hover:text-foreground focus-visible:outline focus-visible:outline-accent",
        className,
      )}
      aria-label={label ?? "Copy"}
    >
      {state === "copied" ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
      {label && <span>{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}</span>}
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? "Copied to clipboard" : state === "failed" ? "Copy failed" : ""}
      </span>
    </button>
  );
}

export function Command({ value, className }: { value: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 border border-border bg-surface py-1.5 pr-1.5 pl-4", className)}>
      <span className="font-mono text-xs text-accent select-none">$</span>
      <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground" title={value}>
        {value}
      </code>
      <CopyButton value={value} />
    </div>
  );
}
