"use client";
/**
 * AuthForm: sign in, sign up and reset password in one card. Optional single sign-on buttons,
 * a show/hide password toggle, inline validation (each error tied to its field, focus moved to
 * the first one), a busy state while your handler runs, a form-level error, and a "check your
 * email" screen after a reset. Uses the right autocomplete hints so password managers work.
 *
 * Use when: a product needs its sign-in, sign-up or forgot-password screen. Put it in AuthSplit
 * for a two-column page, or centre it on its own.
 *
 * Usage:
 * ```tsx
 * <AuthForm
 *   brand={{ name: "Northwind", logo: <Zap /> }}
 *   defaultMode="sign-in"
 *   providers={[{ id: "google", label: "Continue with Google" }]}
 *   onSubmit={async (mode, values) => {
 *     const res = await api.auth(mode, values);
 *     if (!res.ok) return "That email and password don't match.";
 *   }}
 * />
 * ```
 */
import * as React from "react";
import { Check, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";


export type AuthMode = "sign-in" | "sign-up" | "reset";

export type AuthValues = { name?: string; email: string; password?: string; remember?: boolean };

export type AuthProvider = { id: string; label: string; icon?: React.ReactNode; onClick?: () => void };

export type AuthFormProps = {
  brand?: { name: string; logo?: React.ReactNode };
  mode?: AuthMode;
  defaultMode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  /** Return (or resolve to) a string to show it as an error above the form. */
  onSubmit?: (mode: AuthMode, values: AuthValues) => void | string | Promise<void | string>;
  providers?: AuthProvider[];
  /** Real routes for each mode. Without them the links switch the form in place. */
  hrefs?: Partial<Record<AuthMode, string>>;
  /** Adds a required "I agree" checkbox to sign up. */
  termsHref?: string;
  privacyHref?: string;
  /** Minimum new-password length. Default 8. */
  minPassword?: number;
  className?: string;
};

type Errors = Partial<Record<"name" | "email" | "password" | "terms", string>>;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const linkCls = cn("rounded-[2px] font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground", focusRing);

const copy: Record<AuthMode, { title: (name?: string) => string; sub: string; cta: string }> = {
  "sign-in": { title: (n) => (n ? `Sign in to ${n}` : "Welcome back"), sub: "Good to see you again.", cta: "Sign in" },
  "sign-up": { title: () => "Create your account", sub: "It takes about a minute.", cta: "Create account" },
  reset: { title: () => "Reset your password", sub: "We'll email you a link to choose a new one.", cta: "Send reset link" },
};

export function AuthForm({
  brand,
  mode: modeProp,
  defaultMode = "sign-in",
  onModeChange,
  onSubmit,
  providers = [],
  hrefs,
  termsHref,
  privacyHref,
  minPassword = 8,
  className,
}: AuthFormProps) {
  const [innerMode, setInnerMode] = React.useState<AuthMode>(defaultMode);
  const mode = modeProp ?? innerMode;
  const [errors, setErrors] = React.useState<Errors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);
  const id = React.useId();

  const switchTo = (next: AuthMode) => {
    setInnerMode(next);
    setErrors({});
    setFormError(null);
    setSentTo(null);
    onModeChange?.(next);
  };

  const validate = (data: FormData): Errors => {
    const e: Errors = {};
    const email = String(data.get("email") ?? "").trim();
    if (!email) e.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter an email address like name@company.com.";
    if (mode === "sign-up" && !String(data.get("name") ?? "").trim()) e.name = "Enter your name.";
    if (mode !== "reset") {
      const pw = String(data.get("password") ?? "");
      if (!pw) e.password = "Enter your password.";
      else if (mode === "sign-up" && pw.length < minPassword) e.password = `Use at least ${minPassword} characters.`;
    }
    if (mode === "sign-up" && termsHref && !data.get("terms")) e.terms = "Please accept the terms to continue.";
    return e;
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const found = validate(data);
    setErrors(found);
    setFormError(null);
    const firstBad = (["name", "email", "password", "terms"] as const).find((k) => found[k]);
    if (firstBad) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
      return;
    }
    const values: AuthValues = {
      email: String(data.get("email")).trim(),
      ...(mode === "sign-up" ? { name: String(data.get("name")).trim() } : {}),
      ...(mode !== "reset" ? { password: String(data.get("password")) } : {}),
      ...(mode === "sign-in" ? { remember: data.get("remember") === "on" } : {}),
    };
    setBusy(true);
    try {
      const result = await onSubmit?.(mode, values);
      if (typeof result === "string") setFormError(result);
      else if (mode === "reset") setSentTo(values.email);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const modeLink = (to: AuthMode, text: string) =>
    hrefs?.[to] ? (
      <a href={hrefs[to]} className={linkCls}>
        {text}
      </a>
    ) : (
      <button type="button" onClick={() => switchTo(to)} className={linkCls}>
        {text}
      </button>
    );

  const fieldProps = (name: keyof Errors) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": [errors[name] && `${id}-${name}-err`, name === "password" && mode === "sign-up" && `${id}-pw-hint`].filter(Boolean).join(" ") || undefined,
    onInput: () => errors[name] && setErrors((e) => ({ ...e, [name]: undefined })),
  });

  const fieldError = (name: keyof Errors) =>
    errors[name] && (
      <p id={`${id}-${name}-err`} className="text-xs font-medium text-danger">
        {errors[name]}
      </p>
    );

  const invalidCls = (name: keyof Errors) => errors[name] && "border-danger focus:border-danger focus:ring-danger/20";

  return (
    <div className={cn("w-full max-w-sm text-foreground", className)}>
      {brand?.logo && (
        <span aria-hidden className="mb-6 grid size-10 place-items-center rounded-ui bg-primary text-primary-foreground [&>svg]:size-5">
          {brand.logo}
        </span>
      )}

      {sentTo ? (
        <div role="status">
          <span aria-hidden className="mb-4 grid size-10 place-items-center rounded-pill bg-success/15 text-success">
            <MailCheck className="size-5" />
          </span>
          <h2 className="display text-2xl">Check your email</h2>
          <p className="mt-2 text-sm text-muted">
            If an account exists for <span className="font-medium text-foreground">{sentTo}</span>, a reset link is on its way. It works for 30 minutes.
          </p>
          <p className="mt-6 text-sm text-muted">
            Didn&apos;t get it? Check spam, or{" "}
            <button type="button" onClick={() => setSentTo(null)} className={linkCls}>
              try another email
            </button>
            .
          </p>
          <p className="mt-2 text-sm text-muted">{modeLink("sign-in", "Back to sign in")}</p>
        </div>
      ) : (
        <>
          <h2 className="display text-2xl">{copy[mode].title(brand?.name)}</h2>
          <p className="mt-1.5 text-sm text-muted">{copy[mode].sub}</p>

          {providers.length > 0 && mode !== "reset" && (
            <>
              <div className="mt-6 flex flex-col gap-2">
                {providers.map((p) => (
                  <button key={p.id} type="button" onClick={p.onClick} className={buttonVariants({ variant: "outline", className: "w-full normal-case tracking-normal" })}>
                    {p.icon && <span aria-hidden className="[&>svg]:size-4">{p.icon}</span>}
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="my-5 flex items-center gap-3 text-xs text-muted">
                <span aria-hidden className="h-px flex-1 bg-border" />
                or with email
                <span aria-hidden className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form ref={formRef} noValidate onSubmit={submit} aria-label={copy[mode].title(brand?.name)} className={cn("flex flex-col gap-4", !providers.length || mode === "reset" ? "mt-6" : "")}>
            {formError && (
              <div role="alert" className="rounded-[calc(var(--radius)*0.7)] border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger">
                {formError}
              </div>
            )}

            {mode === "sign-up" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-name`} className="text-sm font-medium">
                  Full name
                </label>
                <Input {...fieldProps("name")} autoComplete="name" className={cn(invalidCls("name"))} />
                {fieldError("name")}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-email`} className="text-sm font-medium">
                {mode === "sign-up" ? "Work email" : "Email"}
              </label>
              <Input {...fieldProps("email")} type="email" inputMode="email" autoComplete={mode === "sign-up" ? "email" : "username"} placeholder="name@company.com" className={cn(invalidCls("email"))} />
              {fieldError("email")}
            </div>

            {mode !== "reset" && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor={`${id}-password`} className="text-sm font-medium">
                    Password
                  </label>
                  {mode === "sign-in" && <span className="text-sm">{modeLink("reset", "Forgot password?")}</span>}
                </div>
                <div className="relative">
                  <Input
                    {...fieldProps("password")}
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                    className={cn("pr-11", invalidCls("password"))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    aria-controls={`${id}-password`}
                    className={cn("absolute inset-y-1 right-1 grid w-9 place-items-center rounded-[calc(var(--radius)*0.6)] text-muted transition-colors hover:text-foreground", focusRing)}
                  >
                    {showPassword ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                  </button>
                </div>
                {mode === "sign-up" && !errors.password && (
                  <p id={`${id}-pw-hint`} className="text-xs text-muted">
                    At least {minPassword} characters. A short sentence works well.
                  </p>
                )}
                {fieldError("password")}
              </div>
            )}

            {mode === "sign-in" && (
              <label className="flex w-fit items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="remember" className={cn("size-4 rounded accent-[var(--accent)]", focusRing)} />
                Keep me signed in
              </label>
            )}

            {mode === "sign-up" && termsHref && (
              <div className="flex flex-col gap-1.5">
                <label className="flex items-start gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    {...fieldProps("terms")}
                    className={cn("mt-0.5 size-4 shrink-0 rounded accent-[var(--accent)]", focusRing)}
                  />
                  <span>
                    I agree to the{" "}
                    <a href={termsHref} className={linkCls}>
                      terms
                    </a>
                    {privacyHref && (
                      <>
                        {" "}and{" "}
                        <a href={privacyHref} className={linkCls}>
                          privacy policy
                        </a>
                      </>
                    )}
                    .
                  </span>
                </label>
                {fieldError("terms")}
              </div>
            )}

            <button type="submit" disabled={busy} aria-busy={busy || undefined} className={buttonVariants({ className: "mt-1 w-full" })}>
              {busy && <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
              {busy ? "Please wait…" : copy[mode].cta}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted">
            {mode === "sign-in" && <>New here? {modeLink("sign-up", "Create an account")}</>}
            {mode === "sign-up" && <>Already have an account? {modeLink("sign-in", "Sign in")}</>}
            {mode === "reset" && <>Remembered it? {modeLink("sign-in", "Back to sign in")}</>}
          </p>
        </>
      )}
    </div>
  );
}

/*
 * AuthSplit: a two-column sign-in page. The form side has your brand at the top, the form in
 * the middle and a small footer; the other side is a tinted panel with a customer quote and a
 * few proof points. The panel drops away when the layout is narrower than 768px.
 *
 * Use when: you want sign in, sign up or reset to feel like part of the product's marketing,
 * not a bare form. Put an AuthForm in `children`.
 *
 * Usage:
 * ```tsx
 * <AuthSplit
 *   brand={{ name: "Northwind", logo: <Zap /> }}
 *   quote={{ text: "We closed the books in two days, not ten.", name: "Ana Ruiz", role: "Controller, Lumen" }}
 *   points={["SOC 2 Type II", "99.99% uptime"]}
 * >
 *   <AuthForm />
 * </AuthSplit>
 * ```
 */
export type AuthSplitProps = {
  brand: { name: string; logo?: React.ReactNode; href?: string };
  children: React.ReactNode;
  quote?: { text: string; name: string; role?: string };
  /** Short reassurances listed on the panel. */
  points?: string[];
  /** Small print under the form, like "© 2026 Northwind". */
  footer?: React.ReactNode;
  /** Put the panel on the left instead. */
  reverse?: boolean;
  className?: string;
};

export function AuthSplit({ brand, children, quote, points = [], footer, reverse = false, className }: AuthSplitProps) {
  const brandMark = (
    <span className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
      {brand.logo && (
        <span aria-hidden className="grid size-7 place-items-center rounded-[calc(var(--radius)*0.6)] bg-primary text-primary-foreground [&>svg]:size-4">
          {brand.logo}
        </span>
      )}
      {brand.name}
    </span>
  );
  return (
    <div className={cn("@container w-full bg-background text-foreground", className)}>
      <div className={cn("grid min-h-[inherit] @3xl:grid-cols-2", reverse && "@3xl:[&>*:first-child]:order-2")}>
        <div className="flex flex-col px-6 py-6 @lg:px-10">
          {brand.href ? (
            <a href={brand.href} className="w-fit rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              {brandMark}
            </a>
          ) : (
            brandMark
          )}
          <div className="flex flex-1 items-center justify-center py-10">{children}</div>
          {footer && <div className="text-xs text-muted">{footer}</div>}
        </div>

        <div className="relative hidden overflow-hidden border-border bg-surface-2 @3xl:flex @3xl:flex-col @3xl:justify-end @3xl:border-l">
          <div aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative p-10">
            {quote && (
              <figure>
                <blockquote className="display text-2xl leading-snug text-foreground">“{quote.text}”</blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="font-semibold text-foreground">{quote.name}</span>
                  {quote.role && <span className="text-muted"> · {quote.role}</span>}
                </figcaption>
              </figure>
            )}
            {points.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-2">
                {points.map((p) => (
                  <li key={p} className="flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground">
                    <Check aria-hidden className="size-3.5 text-success" />
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
