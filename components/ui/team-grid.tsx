/**
 * TeamGrid: a marketing "who we are" section of people cards with photo or initials, name, role,
 * a short bio and profile links, plus an optional "we're hiring" card.
 *
 * Use when: an about, services or agency page needs to show the people behind the work.
 * For managing members inside an app (roles, invites), use TeamMembers.
 *
 * Usage:
 * ```tsx
 * <TeamGrid
 *   title="The people doing the work"
 *   people={[{ name: "Ada Park", role: "Automation lead", bio: "Ex-ops at a 40-person agency.", links: [{ label: "LinkedIn", href: "#" }] }]}
 *   hiring={{ title: "Join us", description: "We're looking for a HubSpot specialist.", href: "/careers" }}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type TeamPerson = {
  name: string;
  role: string;
  bio?: string;
  /** Photo URL. Without one, initials are shown on a tinted tile. */
  image?: string;
  links?: { label: string; href: string }[];
};

export type TeamGridProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  people: TeamPerson[];
  hiring?: { title: string; description?: string; href: string };
  columns?: 2 | 3 | 4;
  className?: string;
};

const colClass = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" } as const;

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function TeamGrid({ eyebrow, title, description, people, hiring, columns = 3, className }: TeamGridProps) {
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mb-12 flex max-w-2xl flex-col gap-3">
          {eyebrow && <p className="label text-accent">{eyebrow}</p>}
          {title && <h2 className="display text-3xl leading-[1.1] text-balance md:text-4xl">{title}</h2>}
          {description && <p className="text-base leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      <ul className={cn("grid gap-6 sm:grid-cols-2", colClass[columns])}>
        {people.map((p) => (
          <li key={p.name} className="flex flex-col overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
            <div className="aspect-[4/3] bg-surface-2">
              {p.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image} alt={p.name} className="size-full object-cover" loading="lazy" />
              ) : (
                <div className="grid size-full place-items-center bg-accent/12" aria-hidden>
                  <span className="display text-5xl text-accent">{initials(p.name)}</span>
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <div>
                <h3 className="text-base font-semibold">{p.name}</h3>
                <p className="text-sm text-muted">{p.role}</p>
              </div>
              {p.bio && <p className="text-sm leading-relaxed text-muted">{p.bio}</p>}
              {p.links && p.links.length > 0 && (
                <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2">
                  {p.links.map((l) => (
                    <li key={l.href + l.label}>
                      <a
                        href={l.href}
                        aria-label={`${p.name} on ${l.label}`}
                        className="inline-flex items-center gap-0.5 rounded-control text-xs font-medium text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {l.label}
                        <ArrowUpRight aria-hidden className="size-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
        {hiring && (
          <li>
            <a
              href={hiring.href}
              className="group flex h-full min-h-64 flex-col justify-end gap-2 rounded-ui border border-dashed border-border p-6 transition-colors hover:border-accent hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="display text-2xl">{hiring.title}</span>
              {hiring.description && <span className="text-sm text-muted">{hiring.description}</span>}
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent">
                See open roles
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
            </a>
          </li>
        )}
      </ul>
    </section>
  );
}
