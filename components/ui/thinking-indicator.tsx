"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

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
