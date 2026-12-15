"use client";
/**
 * NewsletterSignup: an email capture with a heading, a privacy note and idle, sending, done and
 * error states. Works as a card or as a full-width band.
 *
 * Use when: collecting email subscribers for a newsletter, a waitlist or new guides.
 * Pass onSubscribe to call your provider; without it, the form posts to `action`.
 *
 * Usage:
 * ```tsx
 * <NewsletterSignup
 *   title="One useful automation a week"
 *   description="Short teardowns of workflows we've rebuilt. No fluff."
 *   onSubscribe={async (email) => { await fetch("/api/subscribe", { method: "POST", body: JSON.stringify({ email }) }); }}
 * />
 * ```
 */
import * as React from "react";
import { Check, Loader2, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type NewsletterSignupProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Called with the email. Throw to show the error state. */
  onSubscribe?: (email: string) => Promise<void> | void;
  /** Form action used when onSubscribe is not given. */
  action?: string;
  buttonLabel?: string;
  placeholder?: string;
  /** Small print under the field. */
  note?: string;
  successMessage?: string;
  /** "card" sits in a bordered surface; "band" spans the page with the copy beside the form. */
  variant?: "card" | "band";
  /** Force a state, for previews and tests. */
  state?: "idle" | "loading" | "success" | "error";
  className?: string;
};

export function NewsletterSignup({
  eyebrow,
  title,
  description,
  onSubscribe,
  action,
  buttonLabel = "Subscribe",
  placeholder = "you@company.com",
  note = "No spam. Unsubscribe in one click.",
  successMessage = "You're in. Check your inbox to confirm.",
  variant = "card",
  state: forced,
  className,
}: NewsletterSignupProps) {
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = React.useState("");
  const id = React.useId();
  const state = forced ?? status;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    if (!onSubscribe) return;
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setStatus("loading");
    setError("");
    try {
      await onSubscribe(email);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong. Try again.");
      setStatus("error");
    }
  }

  const band = variant === "band";

  const copy = (
    <div className={cn("flex flex-col gap-2", band && "max-w-xl")}>
      {eyebrow && <p className="label text-accent">{eyebrow}</p>}
      <h2 className={cn("display leading-tight text-balance", band ? "text-3xl md:text-4xl" : "text-2xl")}>{title}</h2>
      {description && <p className="text-sm leading-relaxed text-muted">{description}</p>}
    </div>
  );

  const form =
    state === "success" ? (
      <p role="status" className="flex items-center gap-2.5 rounded-[calc(var(--radius)*0.7)] bg-success/15 px-4 py-3 text-sm text-success">
        <Check aria-hidden className="size-4 shrink-0" />
        {successMessage}
      </p>
    ) : (
      <form action={action} method={action ? "post" : undefined} onSubmit={submit} className="flex w-full flex-col gap-2">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Mail aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id={`${id}-email`}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={placeholder}
              aria-invalid={state === "error" || undefined}
              aria-describedby={`${id}-note`}
              disabled={state === "loading"}
              className="h-[var(--control-height,2.5rem)] w-full rounded-control border border-border bg-surface pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60 aria-invalid:border-danger"
            />
          </div>
          <Button type="submit" disabled={state === "loading"} aria-busy={state === "loading"}>
            {state === "loading" && <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
            {state === "loading" ? "Subscribing" : buttonLabel}
          </Button>
        </div>
        <p id={`${id}-note`} className={cn("text-xs", state === "error" ? "text-danger" : "text-muted")} role={state === "error" ? "alert" : undefined}>
          {state === "error" ? error || "Something went wrong. Try again." : note}
        </p>
      </form>
    );

  if (band)
    return (
      <section className={cn("border-y border-border bg-surface-2", className)}>
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-14 md:flex-row md:items-center md:justify-between">
          {copy}
          <div className="w-full md:max-w-md">{form}</div>
        </div>
      </section>
    );

  return (
    <section className={cn("flex w-full max-w-lg flex-col gap-5 rounded-ui border border-border bg-surface p-6 shadow-ui md:p-8", className)}>
      {copy}
      {form}
    </section>
  );
}
