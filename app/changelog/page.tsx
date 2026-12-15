import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Rss } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { changelog } from "@/content/changelog";
import { changelogId, pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/changelog", { alternates: { types: { "application/rss+xml": "/changelog/rss.xml" } } });

/** Monday of the week a date falls in, as YYYY-MM-DD. */
function weekOf(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

export default function ChangelogPage() {
  const weeks = new Map<string, typeof changelog>();
  for (const e of changelog) weeks.set(weekOf(e.date), [...(weeks.get(weekOf(e.date)) ?? []), e]);

  return (
    <>
      <PageSchema path="/changelog" />
      <PageHeader
        eyebrow="Changelog"
        title="New this week."
        description="Everything we ship to the library, newest first. New components, themes, guides and tools land here as they go live."
      >
        <a href="/changelog/rss.xml" className="label flex items-center gap-2 self-start text-muted hover:text-accent">
          <Rss className="size-3" /> RSS feed
        </a>
      </PageHeader>
      <div className="mx-auto flex max-w-7xl flex-col gap-14 px-5 py-14">
        {[...weeks].map(([week, entries], wi) => (
          <section key={week} className="grid gap-6 lg:grid-cols-[220px_1fr]">
            <div className="flex flex-col gap-1 lg:sticky lg:top-24 lg:self-start">
              <p className="label text-accent">{wi === 0 ? "Latest" : "Week of"}</p>
              <p className="text-lg font-medium">{fmt(week, { day: "numeric", month: "long", year: "numeric" })}</p>
              <p className="label text-muted">{entries.length} {entries.length === 1 ? "update" : "updates"}</p>
            </div>
            <ol className="flex flex-col border border-border">
              {entries.map((e) => (
                <li key={e.title} id={changelogId(e)} className="group relative scroll-mt-24 flex flex-col gap-3 border-b border-border p-6 last:border-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <time dateTime={e.date} className="label text-muted">{fmt(e.date, { weekday: "short", day: "numeric", month: "short" })}</time>
                    {e.tags.map((t) => (
                      <span key={t} className="label border border-border px-1.5 py-0.5 text-muted">{t}</span>
                    ))}
                  </div>
                  <h2 className="text-xl font-medium">{e.title}</h2>
                  <p className="max-w-3xl text-sm leading-relaxed text-muted">{e.body}</p>
                  {e.href && (
                    <>
                      <span className="label flex items-center gap-2 text-muted transition-colors group-hover:text-accent">
                        See it <ArrowRight className="size-3" />
                      </span>
                      <Link href={e.href} className="absolute inset-0" aria-label={e.title} />
                    </>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
