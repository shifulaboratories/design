import { cn } from "@/lib/utils";

/** The Shifu mark: an eight-arm asterisk. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("size-5 text-accent", className)} aria-hidden>
      <path
        d="M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <Mark />
      <span className="text-[15px] font-semibold tracking-tight">Shifu</span>
      <span className="hidden text-[15px] tracking-tight text-muted sm:inline">Design Library</span>
    </span>
  );
}
