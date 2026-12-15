"use client";
/**
 * ContactSection: a contact page section with a heading, ways to reach you (email, phone, office,
 * response time) and a short enquiry form with a topic picker and sending, sent and error states.
 *
 * Use when: a services or agency site needs a "get in touch" section that turns visitors into leads.
 * Pass onSubmit to send the enquiry; without it the form posts to `action` (e.g. a mailto: or form service).
 *
 * Usage:
 * ```tsx
 * <ContactSection
 *   title="Tell us what's slowing you down"
 *   channels={[{ label: "Email", value: "hello@example.com", href: "mailto:hello@example.com" }]}
 *   topics={["Website", "CRM", "Automation"]}
 *   onSubmit={async (data) => { await fetch("/api/contact", { method: "POST", body: JSON.stringify(data) }); }}
 * />
 * ```
 */
import * as React from "react";
import { Check, Clock, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type ContactChannel = {
  label: string;
  value: string;
  href?: string;
  /** Picks an icon: email, phone, location or hours. */
  kind?: "email" | "phone" | "location" | "hours";
};

export type ContactData = { name: string; email: string; company: string; topic: string; message: string };

export type ContactSectionProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  channels?: ContactChannel[];
  /** Options for "What do you need help with?". Omit to hide the picker. */
  topics?: string[];
  onSubmit?: (data: ContactData) => Promise<void> | void;
  action?: string;
  submitLabel?: string;
  successMessage?: string;
  /** Force a state, for previews and tests. */
  state?: "idle" | "loading" | "success" | "error";
  className?: string;
};

const icons = { email: Mail, phone: Phone, location: MapPin, hours: Clock };

const field =
  "w-full rounded-[calc(var(--radius)*0.7)] border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:opacity-60";

export function ContactSection({
  eyebrow,
  title,
  description,
  channels = [],
  topics,
  onSubmit,
  action,
  submitLabel = "Send message",
  successMessage = "Thanks. We'll reply within one working day.",
  state: forced,
  className,
}: ContactSectionProps) {
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [topic, setTopic] = React.useState(topics?.[0] ?? "");
  const id = React.useId();
  const state = forced ?? status;
  const busy = state === "loading";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    if (!onSubmit) return;
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    setStatus("loading");
    try {
      await onSubmit({ name: get("name"), email: get("email"), company: get("company"), topic, message: get("message") });
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className={cn("mx-auto grid w-full max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.2fr]", className)}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          {eyebrow && <p className="label text-accent">{eyebrow}</p>}
          <h2 className="display text-3xl leading-[1.1] text-balance md:text-5xl">{title}</h2>
          {description && <p className="max-w-md text-base leading-relaxed text-muted">{description}</p>}
        </div>
        {channels.length > 0 && (
          <ul className="flex flex-col gap-4 border-t border-border pt-6">
            {channels.map((c) => {
              const Icon = icons[c.kind ?? "email"];
              return (
                <li key={c.label} className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[calc(var(--radius)*0.6)] border border-border bg-surface text-accent">
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <div className="flex flex-col">
                    <span className="label text-muted">{c.label}</span>
                    {c.href ? (
                      <a
                        href={c.href}
                        className="rounded-control text-sm font-medium transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {c.value}
                      </a>
                    ) : (
                      <span className="text-sm font-medium">{c.value}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="rounded-ui border border-border bg-surface p-6 shadow-ui md:p-8">
        {state === "success" ? (
          <div role="status" className="flex min-h-80 flex-col items-center justify-center gap-3 text-center">
            <span className="grid size-12 place-items-center rounded-pill bg-success/15 text-success">
              <Check aria-hidden className="size-6" />
            </span>
            <p className="display text-xl">Message sent</p>
            <p className="max-w-xs text-sm text-muted">{successMessage}</p>
          </div>
        ) : (
          <form action={action} method={action ? "post" : undefined} onSubmit={submit} className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium">Name</span>
                <input name="name" required autoComplete="name" disabled={busy} className={cn(field, "h-[var(--control-height,2.5rem)]")} />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium">Work email</span>
                <input name="email" type="email" required autoComplete="email" disabled={busy} className={cn(field, "h-[var(--control-height,2.5rem)]")} />
              </label>
            </div>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">
                Company <span className="font-normal text-muted">(optional)</span>
              </span>
              <input name="company" autoComplete="organization" disabled={busy} className={cn(field, "h-[var(--control-height,2.5rem)]")} />
            </label>
            {topics && topics.length > 0 && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">What do you need help with?</legend>
                <input type="hidden" name="topic" value={topic} />
                <div className="flex flex-wrap gap-2">
                  {topics.map((t) => (
                    <label
                      key={t}
                      className={cn(
                        "cursor-pointer rounded-pill border px-3.5 py-1.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                        topic === t ? "border-accent bg-accent/12 text-foreground" : "border-border text-muted hover:text-foreground",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${id}-topic`}
                        value={t}
                        checked={topic === t}
                        onChange={() => setTopic(t)}
                        disabled={busy}
                        className="sr-only"
                      />
                      {t}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">What&apos;s taking up your week?</span>
              <textarea name="message" required rows={4} disabled={busy} className={cn(field, "resize-y py-2.5")} />
            </label>
            {state === "error" && (
              <p role="alert" className="rounded-[calc(var(--radius)*0.7)] bg-danger/15 px-3 py-2 text-sm text-danger">
                That didn&apos;t send. Check your connection and try again.
              </p>
            )}
            <Button type="submit" size="lg" disabled={busy} aria-busy={busy} className="self-start">
              {busy && <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
              {busy ? "Sending" : submitLabel}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
