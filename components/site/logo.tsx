import { settings } from "@/lib/settings";
import { cn } from "@/lib/utils";

const { logo } = settings;

/** The logo from company/settings.ts, in the accent colour. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox={logo.viewBox} className={cn("size-5 text-accent", className)} aria-hidden>
      <path d={logo.path} fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <Mark />
      <span className="text-sm font-semibold tracking-[0.08em]">{logo.word}</span>
      {logo.suffix && <span className="label hidden text-muted sm:inline">{logo.suffix}</span>}
    </span>
  );
}
