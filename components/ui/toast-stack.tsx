/**
 * ToastStack: stacked notifications that sit as a neat deck and fan out on hover or focus, with tones, actions, dismiss and auto-dismiss.
 *
 * Use when: an app or demo needs lightweight confirmations ("Saved", "Invite sent") that pile up without covering the page.
 *
 * Usage:
 * ```tsx
 * const toasts = useToasts();
 * <Button onClick={() => toasts.push({ title: "Invite sent", description: "Dana will get an email.", tone: "success" })}>Invite</Button>
 * <ToastStack toasts={toasts.items} onDismiss={toasts.dismiss} className="fixed bottom-6 right-6" />
 * ```
 */
"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Toast = {
  id: string;
  title: string;
  description?: string;
  tone?: "info" | "success" | "danger";
  action?: { label: string; onClick: () => void };
};

/** A tiny toast store. `push` returns the id; toasts close themselves after `duration` ms (0 keeps them). */
export function useToasts({ duration = 5000, max = 5 }: { duration?: number; max?: number } = {}) {
  const [items, setItems] = React.useState<Toast[]>([]);
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = React.useCallback((id: string) => {
    setItems((all) => all.filter((t) => t.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const push = React.useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = Math.random().toString(36).slice(2);
      setItems((all) => [{ ...toast, id }, ...all].slice(0, max));
      if (duration > 0) timers.current.set(id, setTimeout(() => dismiss(id), duration));
      return id;
    },
    [dismiss, duration, max],
  );

  React.useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);

  return { items, push, dismiss };
}

const toneIcon = {
  info: <Info className="size-4 text-accent" aria-hidden />,
  success: <CircleCheck className="size-4 text-success" aria-hidden />,
  danger: <CircleAlert className="size-4 text-danger" aria-hidden />,
};

export function ToastStack({
  toasts,
  onDismiss,
  className,
}: {
  /** Newest first. */
  toasts: Toast[];
  onDismiss: (id: string) => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const GAP = 10;
  const HEIGHT = 72;

  return (
    <section
      aria-label="Notifications"
      aria-live="polite"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
      className={cn("relative w-[min(100%,22rem)]", className)}
      style={{ height: toasts.length === 0 ? 0 : open ? toasts.length * (HEIGHT + GAP) - GAP : HEIGHT + Math.min(toasts.length - 1, 2) * 8 }}
    >
      {toasts.map((t, i) => {
        const hidden = !open && i > 2;
        const y = open ? i * (HEIGHT + GAP) : i * 8;
        const scale = open ? 1 : 1 - i * 0.05;
        const tucked = !open && i > 0;
        return (
          <div
            key={t.id}
            role="status"
            inert={tucked || hidden}
            className={cn(
              "absolute inset-x-0 top-0 flex min-h-[72px] items-start gap-3 rounded-ui border border-border bg-surface p-3.5 pr-9 shadow-ui",
              "origin-top transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              "animate-[toast-in_300ms_cubic-bezier(0.22,1,0.36,1)]",
            )}
            style={{
              transform: `translateY(${y}px) scale(${scale})`,
              zIndex: toasts.length - i,
              opacity: hidden ? 0 : 1,
              pointerEvents: hidden ? "none" : undefined,
            }}
          >
            <span className="mt-0.5 shrink-0">{toneIcon[t.tone ?? "info"]}</span>
            <div className={cn("flex min-w-0 flex-1 flex-col gap-0.5", tucked && "invisible")}>
              <p className="truncate text-sm font-medium">{t.title}</p>
              {t.description && <p className="line-clamp-1 text-[13px] text-muted">{t.description}</p>}
            </div>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  onDismiss(t.id);
                }}
                className={cn(
                  "label-case shrink-0 self-center rounded-control bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  tucked && "invisible",
                )}
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => onDismiss(t.id)}
              className={cn("absolute right-2 top-2 rounded-full p-1 text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent", tucked && "invisible")}
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
      <style>{`@keyframes toast-in{from{opacity:0;translate:0 -12px}to{opacity:1;translate:0 0}}`}</style>
    </section>
  );
}
