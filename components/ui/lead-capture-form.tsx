"use client";
/**
 * LeadCaptureForm: a "work with us" / get-a-quote form that feeds a CRM. Name, work email,
 * company, size, interest chips, budget, a message and consent, with inline validation on blur,
 * a submitting state, a success panel and a recoverable error. `onSubmit` receives clean values.
 *
 * Use when: a landing page, contact page or client portal needs to capture qualified leads,
 * with the fields a sales team needs to route and score them.
 *
 * Usage:
 * ```tsx
 * <LeadCaptureForm
 *   interests={["Website", "CRM setup", "Automation"]}
 *   onSubmit={async (values) => {
 *     await fetch("/api/leads", { method: "POST", body: JSON.stringify(values) });
 *   }}
 * />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type LeadValues = {
  name: string;
  email: string;
  company: string;
  size: string;
  interests: string[];
  budget: string;
  message: string;
  consent: boolean;
};

export type LeadCaptureFormProps = {
  title?: string;
  description?: string;
  interests?: string[];
  sizes?: string[];
  budgets?: string[];
  submitLabel?: string;
  /** Reject or throw to show the error banner; the form keeps its values. */
  onSubmit?: (values: LeadValues) => void | Promise<unknown>;
  /** Shown after a successful submit. */
  successTitle?: string;
  successMessage?: string;
  /** Rejects personal email domains like gmail.com. */
  requireWorkEmail?: boolean;
  privacyHref?: string;
  className?: string;
};

type Errors = Partial<Record<keyof LeadValues, string>>;

const personal = /@(gmail|yahoo|hotmail|outlook|icloud|aol|proton(mail)?)\./i;
const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const field =
  "w-full rounded-[calc(var(--radius)*0.7)] border bg-surface px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

const empty: LeadValues = { name: "", email: "", company: "", size: "", interests: [], budget: "", message: "", consent: false };

function validate(v: LeadValues, requireWorkEmail: boolean): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Add your name.";
  if (!emailOk.test(v.email.trim())) e.email = "Enter a valid email.";
  else if (requireWorkEmail && personal.test(v.email)) e.email = "Use your work email so we can find your company.";
  if (!v.company.trim()) e.company = "Add your company.";
  if (!v.interests.length) e.interests = "Pick at least one.";
  if (!v.consent) e.consent = "We need your OK to contact you.";
  return e;
}

export function LeadCaptureForm({
  title = "Tell us what you need",
  description = "We reply within one business day.",
  interests = ["Website", "CRM setup", "Automation", "Internal tools"],
  sizes = ["1–10", "11–50", "51–200", "200+"],
  budgets = ["Under $5K", "$5K–$20K", "$20K–$50K", "$50K+"],
  submitLabel = "Send",
  onSubmit,
  successTitle = "Thanks, we've got it",
  successMessage = "Someone from our team will email you within one business day.",
  requireWorkEmail = true,
  privacyHref,
  className,
}: LeadCaptureFormProps) {
  const [values, setValues] = React.useState<LeadValues>(empty);
  const [touched, setTouched] = React.useState<Partial<Record<keyof LeadValues, boolean>>>({});
  const [status, setStatus] = React.useState<"idle" | "submitting" | "success" | "error">("idle");
  const [failMsg, setFailMsg] = React.useState("");
  const id = React.useId();
  const successRef = React.useRef<HTMLDivElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  const errors = validate(values, requireWorkEmail);
  const show = (k: keyof LeadValues) => (touched[k] ? errors[k] : undefined);

  function set<K extends keyof LeadValues>(k: K, v: LeadValues[K]) {
    setValues((s) => ({ ...s, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, company: true, interests: true, consent: true });
    if (Object.keys(errors).length) {
      // Wait for the error attributes to render, then focus the first invalid field.
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    setStatus("submitting");
    try {
      await onSubmit?.({ ...values, name: values.name.trim(), email: values.email.trim(), company: values.company.trim(), message: values.message.trim() });
      setStatus("success");
      requestAnimationFrame(() => successRef.current?.focus());
    } catch (err) {
      setFailMsg(err instanceof Error && err.message ? err.message : "Something went wrong sending your details.");
      setStatus("error");
    }
  }

  const wrap = cn("@container w-full max-w-xl rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);
  const card = "rounded-ui border border-border bg-surface p-5 shadow-ui @md:p-6";

  if (status === "success") {
    return (
      <div className={wrap}>
        <div ref={successRef} tabIndex={-1} role="status" className={cn(card, "flex flex-col items-center gap-3 py-12 text-center focus:outline-none")}>
          <span className="flex size-12 items-center justify-center rounded-full bg-success/12 text-success">
            <CheckCircle2 className="size-6" />
          </span>
          <p className="text-base font-semibold text-foreground">{successTitle}</p>
          <p className="max-w-sm text-[13px] text-muted">{successMessage}</p>
          <button
            type="button"
            onClick={() => {
              setValues(empty);
              setTouched({});
              setStatus("idle");
            }}
            className={cn("mt-1 text-xs font-medium text-muted underline underline-offset-2 hover:text-foreground", focus)}
          >
            Send another
          </button>
        </div>
      </div>
    );
  }

  const busy = status === "submitting";
  const errId = (k: string) => `${id}-${k}-err`;
  const borderFor = (k: keyof LeadValues) => (show(k) ? "border-danger" : "border-border");

  return (
    <div className={wrap}>
      <form ref={formRef} onSubmit={submit} noValidate className={cn(card, "flex flex-col gap-4")} aria-busy={busy || undefined}>
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>

        {status === "error" && (
          <div role="alert" className="flex items-start gap-2 rounded-[calc(var(--radius)*0.7)] border border-danger/25 bg-danger/5 px-3 py-2 text-[13px] text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>{failMsg} Your answers are still here. Try again.</span>
          </div>
        )}

        <div className="grid gap-4 @md:grid-cols-2">
          {(
            [
              { k: "name", label: "Name", type: "text", auto: "name", ph: "Maya Chen" },
              { k: "email", label: "Work email", type: "email", auto: "email", ph: "maya@company.com" },
            ] as const
          ).map((f) => (
            <div key={f.k} className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-${f.k}`} className="text-[13px] font-medium text-foreground">
                {f.label}
              </label>
              <input
                id={`${id}-${f.k}`}
                type={f.type}
                autoComplete={f.auto}
                placeholder={f.ph}
                value={values[f.k]}
                disabled={busy}
                aria-invalid={!!show(f.k)}
                aria-describedby={show(f.k) ? errId(f.k) : undefined}
                onChange={(e) => set(f.k, e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, [f.k]: true }))}
                className={cn(field, borderFor(f.k))}
              />
              {show(f.k) && (
                <p id={errId(f.k)} className="text-xs text-danger">
                  {show(f.k)}
                </p>
              )}
            </div>
          ))}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-company`} className="text-[13px] font-medium text-foreground">
              Company
            </label>
            <input
              id={`${id}-company`}
              autoComplete="organization"
              placeholder="Northwind"
              value={values.company}
              disabled={busy}
              aria-invalid={!!show("company")}
              aria-describedby={show("company") ? errId("company") : undefined}
              onChange={(e) => set("company", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, company: true }))}
              className={cn(field, borderFor("company"))}
            />
            {show("company") && (
              <p id={errId("company")} className="text-xs text-danger">
                {show("company")}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-size`} className="text-[13px] font-medium text-foreground">
              Team size <span className="font-normal text-muted">(optional)</span>
            </label>
            <select
              id={`${id}-size`}
              value={values.size}
              disabled={busy}
              onChange={(e) => set("size", e.target.value)}
              className={cn(field, "border-border", !values.size && "text-muted")}
            >
              <option value="">Choose…</option>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s} people
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="flex flex-col gap-1.5" aria-describedby={show("interests") ? errId("interests") : undefined}>
          <legend className="mb-1.5 text-[13px] font-medium text-foreground">What can we help with?</legend>
          <div className="flex flex-wrap gap-1.5">
            {interests.map((i) => {
              const on = values.interests.includes(i);
              return (
                <label
                  key={i}
                  className={cn(
                    "cursor-pointer rounded-pill border px-3 py-1.5 text-[13px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                    on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted hover:border-foreground/30 hover:text-foreground",
                  )}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    disabled={busy}
                    onChange={() => {
                      set("interests", on ? values.interests.filter((x) => x !== i) : [...values.interests, i]);
                      setTouched((t) => ({ ...t, interests: true }));
                    }}
                  />
                  {i}
                </label>
              );
            })}
          </div>
          {show("interests") && (
            <p id={errId("interests")} className="text-xs text-danger">
              {show("interests")}
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-foreground">
            Budget <span className="font-normal text-muted">(optional)</span>
          </legend>
          <div className="grid grid-cols-2 gap-1 rounded-[calc(var(--radius)*0.7)] bg-surface-2 p-1 @md:grid-cols-4">
            {budgets.map((b) => (
              <label
                key={b}
                className={cn(
                  "cursor-pointer rounded-[calc(var(--radius)*0.5)] px-2 py-1.5 text-center text-xs font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                  values.budget === b ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                )}
              >
                <input type="radio" name={`${id}-budget`} className="sr-only" checked={values.budget === b} disabled={busy} onChange={() => set("budget", b)} />
                {b}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-message`} className="text-[13px] font-medium text-foreground">
            Anything else? <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id={`${id}-message`}
            rows={3}
            value={values.message}
            disabled={busy}
            onChange={(e) => set("message", e.target.value)}
            placeholder="The tools you use today and what slows you down."
            className={cn(field, "resize-y border-border")}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-2.5 text-[13px] text-muted">
            <input
              type="checkbox"
              checked={values.consent}
              disabled={busy}
              aria-invalid={!!show("consent")}
              aria-describedby={show("consent") ? errId("consent") : undefined}
              onChange={(e) => {
                set("consent", e.target.checked);
                setTouched((t) => ({ ...t, consent: true }));
              }}
              className="mt-0.5 size-4 shrink-0 rounded accent-[var(--accent)]"
            />
            <span>
              You can contact me about this request.
              {privacyHref && (
                <>
                  {" "}
                  <a href={privacyHref} className={cn("underline underline-offset-2 hover:text-foreground", focus)}>
                    Privacy
                  </a>
                </>
              )}
            </span>
          </label>
          {show("consent") && (
            <p id={errId("consent")} className="pl-6.5 text-xs text-danger">
              {show("consent")}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className={cn(
            "group inline-flex items-center justify-center gap-2 rounded-pill bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-70",
            focus,
          )}
        >
          {busy ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : null}
          {busy ? "Sending…" : status === "error" ? "Try again" : submitLabel}
          {!busy && <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />}
        </button>
      </form>
    </div>
  );
}
