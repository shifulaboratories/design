/**
 * ArticleCards: a blog or resources section with an optional large featured post and a grid of
 * article cards (cover, category, title, excerpt, author, date and read time), plus a "view all" link.
 * Takes loading and empty states.
 *
 * Use when: listing blog posts, guides, case studies or changelog entries on a marketing page or a
 * blog index.
 *
 * Usage:
 * ```tsx
 * <ArticleCards
 *   title="From the blog"
 *   viewAll={{ label: "All posts", href: "/blog" }}
 *   articles={[{ title: "Why your CRM is a spreadsheet again", href: "/blog/crm", category: "CRM", date: "Dec 9, 2026", readTime: "6 min" }]}
 *   featureFirst
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type Article = {
  title: string;
  href: string;
  excerpt?: string;
  category?: string;
  /** Cover image URL. Without one, a tinted panel with the category is shown. */
  image?: string;
  author?: { name: string; image?: string };
  /** Display date, already formatted. */
  date?: string;
  readTime?: string;
};

export type ArticleCardsProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  articles: Article[];
  /** Show the first article as a wide featured card. */
  featureFirst?: boolean;
  viewAll?: { label: string; href: string };
  state?: "ready" | "loading" | "empty";
  emptyText?: string;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Cover({ a, className }: { a: Article; className?: string }) {
  return (
    <div className={cn("overflow-hidden bg-surface-2", className)}>
      {a.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={a.image}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : (
        <div className="grid size-full place-items-center bg-accent/12" aria-hidden>
          <span className="display text-2xl text-accent">{a.category ?? "Read"}</span>
        </div>
      )}
    </div>
  );
}

function Meta({ a }: { a: Article }) {
  const bits = [a.date, a.readTime && `${a.readTime} read`].filter(Boolean);
  if (!a.author && bits.length === 0) return null;
  return (
    <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-muted">
      {a.author && (
        <>
          <span className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-pill bg-surface-2 text-[10px] font-semibold text-foreground" aria-hidden>
            {a.author.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.author.image} alt="" className="size-full object-cover" />
            ) : (
              a.author.name
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
            )}
          </span>
          <span className="font-medium text-foreground">{a.author.name}</span>
          {bits.length > 0 && <span aria-hidden>·</span>}
        </>
      )}
      {bits.join(" · ")}
    </div>
  );
}

function Card({ a, featured }: { a: Article; featured?: boolean }) {
  return (
    <a
      href={a.href}
      className={cn(
        "group flex h-full overflow-hidden rounded-ui border border-border bg-surface shadow-ui transition-colors hover:border-accent",
        featured ? "flex-col md:flex-row" : "flex-col",
        focus,
      )}
    >
      <Cover a={a} className={featured ? "aspect-[16/9] md:aspect-auto md:w-3/5" : "aspect-[16/9]"} />
      <div className={cn("flex flex-1 flex-col gap-2", featured ? "p-6 md:p-8" : "p-5")}>
        {a.category && <p className="label text-accent">{a.category}</p>}
        <h3 className={cn("display leading-snug text-balance group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4", featured ? "text-2xl md:text-3xl" : "text-lg")}>
          {a.title}
        </h3>
        {a.excerpt && <p className={cn("leading-relaxed text-muted", featured ? "text-base" : "line-clamp-3 text-sm")}>{a.excerpt}</p>}
        <Meta a={a} />
      </div>
    </a>
  );
}

export function ArticleCards({
  eyebrow,
  title,
  description,
  articles,
  featureFirst,
  viewAll,
  state = "ready",
  emptyText = "No posts yet. Check back soon.",
  className,
}: ArticleCardsProps) {
  const [first, ...rest] = articles;
  const showFeatured = featureFirst && state === "ready" && first;
  const grid = showFeatured ? rest : articles;

  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)} aria-busy={state === "loading" || undefined}>
      {(eyebrow || title || description || viewAll) && (
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex max-w-2xl flex-col gap-3">
            {eyebrow && <p className="label text-accent">{eyebrow}</p>}
            {title && <h2 className="display text-3xl leading-[1.1] text-balance md:text-4xl">{title}</h2>}
            {description && <p className="text-base leading-relaxed text-muted">{description}</p>}
          </div>
          {viewAll && (
            <a
              href={viewAll.href}
              className={cn("group inline-flex shrink-0 items-center gap-1.5 self-start rounded-control text-sm font-medium transition-colors hover:text-accent md:self-auto", focus)}
            >
              {viewAll.label}
              <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </a>
          )}
        </div>
      )}

      {state === "loading" ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading posts">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex flex-col overflow-hidden rounded-ui border border-border bg-surface">
              <div className="aspect-[16/9] animate-pulse bg-surface-2 motion-reduce:animate-none" />
              <div className="flex flex-col gap-3 p-5">
                <div className="h-3 w-16 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
                <div className="h-5 w-4/5 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
                <div className="h-3 w-full animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
              </div>
            </li>
          ))}
        </ul>
      ) : state === "empty" || articles.length === 0 ? (
        <p className="rounded-ui border border-dashed border-border px-6 py-14 text-center text-sm text-muted">{emptyText}</p>
      ) : (
        <div className="flex flex-col gap-6">
          {showFeatured && <Card a={first} featured />}
          {grid.length > 0 && (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {grid.map((a) => (
                <li key={a.href}>
                  <Card a={a} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
