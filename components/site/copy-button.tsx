"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label, className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className={cn(
        "label inline-flex h-8 items-center gap-2 rounded-control border border-border bg-surface px-3 text-muted transition-colors hover:text-foreground",
        className,
      )}
      aria-label={label ?? "Copy"}
    >
      {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
      {label && <span>{copied ? "Copied" : label}</span>}
    </button>
  );
}

export function Command({ value, className }: { value: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-ui border border-border bg-surface py-1.5 pr-1.5 pl-4 shadow-ui", className)}>
      <span className="font-mono text-xs text-muted select-none">$</span>
      <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">{value}</code>
      <CopyButton value={value} />
    </div>
  );
}
