/**
 * CompanyProfile: an account card for a CRM. Logo or initials, name and domain, a health chip,
 * firmographics (industry, size, location), revenue and open-pipeline figures, key contacts and
 * tags. Has loading, empty and error states.
 *
 * Use when: an account page, a deal sidebar or a hover card needs a company's key facts and
 * relationship health in one glance.
 *
 * Usage:
 * ```tsx
 * <CompanyProfile
 *   company={{ name: "Northwind Plumbing", domain: "northwind.co", industry: "Home services", size: "45 staff", location: "Austin, TX", health: "good" }}
 *   stats={[{ label: "Lifetime value", value: "$84K" }, { label: "Open pipeline", value: "$22K" }]}
 *   contacts={[{ name: "Maya Chen", role: "Owner" }]}
 * />
 * ```
 */
import * as React from "react";
import { AlertTriangle, Building2, Globe, MapPin, RotateCw, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type CompanyHealth = "good" | "watch" | "risk";

export type CompanyProfileCompany = {
  name: string;
  domain?: string;
  logoUrl?: string;
  industry?: string;
  size?: string;
  location?: string;
  health?: CompanyHealth;
  /** One line, like "Customer since 2023 · Owner: Ana Ruiz". */
  summary?: string;
  tags?: string[];
};

export type CompanyProfileProps = {
  company?: CompanyProfileCompany;
  /** Two to four figures. */
  stats?: { label: string; value: string; hint?: string }[];
  contacts?: { name: string; role?: string; href?: string }[];
  href?: string;
  state?: "ready" | "loading" | "empty" | "error";
  error?: string;
  onRetry?: () => void;
  className?: string;
};

const healthMeta: Record<CompanyHealth, { label: string; cls: string }> = {
  good: { label: "Healthy", cls: "bg-success/12 text-success" },
  watch: { label: "Watch", cls: "bg-warning/12 text-warning" },
  risk: { label: "At risk", cls: "bg-danger/10 text-danger" },
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

export function CompanyProfile({
  company,
  stats = [],
  contacts = [],
  href,
  state = "ready",
  error = "We couldn't load this company.",
  onRetry,
  className,
}: CompanyProfileProps) {
  const card = cn("w-full max-w-md rounded-ui border border-border bg-surface shadow-ui", className);

  if (state === "loading") {
    return (
      <div className={cn(card, "flex flex-col gap-4 p-5")} aria-busy>
        <span className="sr-only">Loading company</span>
        <div className="flex items-center gap-3">
          <Bone className="size-11 rounded-[calc(var(--radius)*0.7)]" />
          <div className="flex flex-1 flex-col gap-2">
            <Bone className="h-4 w-36" />
            <Bone className="h-3 w-24" />
          </div>
        </div>
        <Bone className="h-3 w-full" />
        <div className="grid grid-cols-2 gap-2">
          <Bone className="h-14" />
          <Bone className="h-14" />
        </div>
        <Bone className="h-8 w-2/3" />
      </div>
    );
  }

  if (state === "error" || state === "empty" || !company) {
    const isError = state === "error";
    return (
      <div role={isError ? "alert" : undefined} className={cn(card, "flex flex-col items-center gap-3 px-6 py-10 text-center")}>
        <span className={cn("flex size-10 items-center justify-center rounded-full", isError ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}>
          {isError ? <AlertTriangle className="size-5" /> : <Building2 className="size-5" />}
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">{isError ? "Company didn't load" : "No company linked"}</p>
          <p className="mt-1 text-[13px] text-muted">{isError ? error : "Link this record to a company to see its details here."}</p>
        </div>
        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2", focus)}
          >
            <RotateCw className="size-3.5" /> Try again
          </button>
        )}
      </div>
    );
  }

  const health = company.health ? healthMeta[company.health] : null;
  const facts = [
    company.industry && { Icon: Building2, text: company.industry },
    company.size && { Icon: Users, text: company.size },
    company.location && { Icon: MapPin, text: company.location },
  ].filter(Boolean) as { Icon: typeof Building2; text: string }[];

  return (
    <article className={cn(card, "flex flex-col gap-4 p-5")} aria-label={company.name}>
      <header className="flex items-start gap-3">
        {company.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={company.logoUrl} alt="" className="size-11 shrink-0 rounded-[calc(var(--radius)*0.7)] border border-border object-contain p-1" />
        ) : (
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.7)] bg-foreground text-sm font-semibold text-background">
            {initials(company.name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold leading-tight text-foreground">
              {href ? (
                <a href={href} className={cn("hover:underline", focus)}>
                  {company.name}
                </a>
              ) : (
                company.name
              )}
            </h3>
            {health && <span className={cn("shrink-0 rounded-pill px-2 py-0.5 text-[11px] font-medium", health.cls)}>{health.label}</span>}
          </div>
          {company.domain && (
            <a
              href={`https://${company.domain}`}
              target="_blank"
              rel="noreferrer"
              className={cn("mt-0.5 inline-flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-accent", focus)}
            >
              <Globe className="size-3" /> {company.domain}
            </a>
          )}
        </div>
      </header>

      {company.summary && <p className="text-[13px] text-muted">{company.summary}</p>}

      {facts.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-foreground">
          {facts.map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-1.5">
              <Icon aria-hidden className="size-3.5 text-muted" /> {text}
            </li>
          ))}
        </ul>
      )}

      {stats.length > 0 && (
        <dl className="grid gap-1.5 rounded-[calc(var(--radius)*0.7)] bg-surface-2 p-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(stats.length, 4)}, minmax(0, 1fr))` }}>
          {stats.map((s) => (
            <div key={s.label} className="rounded-[calc(var(--radius)*0.5)] bg-surface px-3 py-2">
              <dt className="truncate text-[11px] text-muted">{s.label}</dt>
              <dd className="text-[15px] font-semibold tabular-nums text-foreground">{s.value}</dd>
              {s.hint && <dd className="truncate text-[11px] text-muted">{s.hint}</dd>}
            </div>
          ))}
        </dl>
      )}

      {contacts.length > 0 && (
        <section aria-label="Key contacts">
          <h4 className="mb-1.5 text-xs font-medium text-muted">Key contacts</h4>
          <ul className="flex flex-col gap-1">
            {contacts.map((p) => {
              const body = (
                <>
                  <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-accent/12 text-[10px] font-semibold text-accent">
                    {initials(p.name)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">{p.name}</span>
                  {p.role && <span className="shrink-0 text-xs text-muted">{p.role}</span>}
                </>
              );
              const cls = "flex items-center gap-2.5 rounded-[calc(var(--radius)*0.7)] px-1.5 py-1";
              return (
                <li key={p.name}>
                  {p.href ? (
                    <a href={p.href} className={cn(cls, "transition-colors hover:bg-surface-2", focus)}>
                      {body}
                    </a>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {company.tags && company.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {company.tags.map((t) => (
            <li key={t} className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">
              {t}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
