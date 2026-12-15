"use client";
/**
 * AnnouncementBar: a thin strip above the navbar with a short message, an optional tag and link,
 * and an optional close button that remembers the dismissal for the session.
 *
 * Use when: announcing one thing site-wide, like a launch, an event or a new guide, above the navbar.
 *
 * Usage:
 * ```tsx
 * <AnnouncementBar tag="New" message="Workflow audits are open for January." link={{ label: "Book a slot", href: "/contact" }} dismissible />
 * ```
 */
import * as React from "react";
import { ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type AnnouncementBarProps = {
  message: string;
  /** Short pill before the message, like "New" or "Beta". */
  tag?: string;
  link?: { label: string; href: string };
  /** Show a close button. The dismissal lasts for the browser session. */
  dismissible?: boolean;
  /** sessionStorage key for the dismissal; change it to show a new announcement. */
  storageKey?: string;
  /** "accent" fills the bar with the accent colour; "subtle" sits on surface-2. */
  tone?: "subtle" | "accent";
  className?: string;
};

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readDismissed(key: string) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function AnnouncementBar({
  message,
  tag,
  link,
  dismissible,
  storageKey = "announcement-dismissed",
  tone = "subtle",
  className,
}: AnnouncementBarProps) {
  const [closed, setClosed] = React.useState(false);
  const stored = React.useSyncExternalStore(subscribe, () => readDismissed(storageKey), () => false);
  const hidden = closed || (dismissible && stored);

  if (hidden) return null;

  const accent = tone === "accent";
  const focus = cn(
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    accent ? "focus-visible:outline-accent-foreground" : "focus-visible:outline-accent",
  );

  return (
    <div
      role="region"
      aria-label="Announcement"
      className={cn(
        "relative flex min-h-10 items-center justify-center gap-3 px-10 py-2 text-center text-sm",
        accent ? "bg-accent text-accent-foreground" : "border-b border-border bg-surface-2 text-foreground",
        className,
      )}
    >
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        {tag && (
          <span
            className={cn(
              "label rounded-pill px-2 py-0.5 text-[10px]",
              accent ? "bg-accent-foreground text-accent" : "bg-accent text-accent-foreground",
            )}
          >
            {tag}
          </span>
        )}
        <span>{message}</span>
        {link && (
          <a
            href={link.href}
            className={cn("group inline-flex items-center gap-1 rounded-control font-medium underline-offset-4 hover:underline", focus)}
          >
            {link.label}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </a>
        )}
      </p>
      {dismissible && (
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            setClosed(true);
            try {
              sessionStorage.setItem(storageKey, "1");
            } catch {
              /* storage blocked: hide for this render only */
            }
          }}
          className={cn(
            "absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-control transition-opacity hover:opacity-70",
            focus,
          )}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
