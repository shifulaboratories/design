import type { Metadata } from "next";
import { HoverLink as Link } from "@/components/site/hover-link";
import { ArrowRight, Lock, Server, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { KanbanBoard } from "@/components/ui/kanban-board";
import { Navbar } from "@/components/ui/navbar";
import { StatCard } from "@/components/ui/stat-card";
import { TrustChips } from "@/components/ui/trust-chips";
import { Badge } from "@/components/ui/badge";
import { BuiltByShifu } from "@/components/site/built-by-shifu";
import { Command } from "@/components/site/copy-button";
import { LazyMount } from "@/components/site/lazy-mount";
import { PreviewScope, ThemePicker } from "@/components/site/preview-theme";
import { categories, registry } from "@/registry";
import { demos } from "@/registry/demos";
import { themes } from "@/lib/themes";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

const featured: Record<string, string> = { primitives: "button", blocks: "stat-card", dashboard: "donut-breakdown", crm: "deal-pipeline", agent: "task-rows", automation: "automation-rule", ops: "approval-queue", forms: "combobox", app: "tabs", sections: "pricing" };

export const metadata: Metadata = pageMetadata("/");

export default function Home() {
  return (
    <>
      <PageSchema path="/" />
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)] opacity-60" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 pt-20 pb-16 md:pt-28 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div className="flex min-w-0 flex-col gap-8">
            <Eyebrow>Shifu Labs · Free, open-source design library</Eyebrow>
            <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">
              <span className="block">Pick a theme.</span>
              <span className="block">Copy a part.</span>
              <span className="block">
                Ship the site<span className="text-accent">.</span>
              </span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              The themes and components behind every Shifu Labs property, published free for anyone to use. No
              account, no paywall, no pro tier. Each part is one React file you own, and a few tokens change the
              whole set.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/components" className={buttonVariants({ size: "lg" })}>
                Browse components <ArrowRight className="size-4" />
              </Link>
              <Link href="/docs" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Read the docs
              </Link>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <p className="label text-muted">Install any part with the shadcn CLI</p>
            <Command value="npx shadcn@latest add https://design.shifulab.com/r/hero.json" />
            <Command value="npx shadcn@latest add https://design.shifulab.com/r/theme-soft.json" />
          </div>
        </div>
        <dl className="relative mx-auto grid max-w-7xl grid-cols-2 border-t border-border md:grid-cols-4">
          {[
            ["Components", String(registry.length).padStart(2, "0")],
            ["Themes", String(themes.length).padStart(2, "0")],
            ["Price", "Free"],
            ["License", "MIT"],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1 border-border px-5 py-6 not-first:border-l max-md:nth-3:border-l-0 max-md:nth-[n+3]:border-t">
              <dt className="label text-muted">{k}</dt>
              <dd className="display text-3xl">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Theme showcase */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex flex-col gap-4">
            <Eyebrow index="01">Theming</Eyebrow>
            <h2 className="display max-w-2xl text-4xl md:text-5xl">One set of parts. Many looks.</h2>
            <p className="max-w-xl text-muted">
              Every component reads the same twenty-odd tokens. Switch the theme and the same markup turns into a
              different site. Your choice follows you across the library.
            </p>
          </div>
          <ThemePicker size="lg" className="flex-wrap" />
        </div>
        <PreviewScope className="overflow-hidden border border-border">
          <Navbar
            floating
            brand="Northwind Ops"
            links={[
              { label: "Overview", href: "#" },
              { label: "Pipeline", href: "#" },
              { label: "Reports", href: "#" },
            ]}
            cta={{ label: "New deal", href: "#" }}
          />
          <div className="flex flex-col gap-4 p-4 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="label text-muted">All deals · Q4</p>
                <h3 className="display mt-1 text-3xl">Monday morning, every deal on the clock.</h3>
              </div>
              <Badge tone="success" dot>Synced 2m ago</Badge>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <StatCard label="Value in pipeline" value="$18.4M" progress={72} segments={10} footer="1,042 open deals" />
              <StatCard label="Longest wait" value="41" unit="days" tone="warning" progress={82} footer="Alvarez · Review" />
              <StatCard label="Closed this month" value="$1.15M" tone="success" progress={64} footer="64 closed · $1.5M goal" />
            </div>
            <div className="overflow-x-auto">
              <KanbanBoard
                className="min-w-[640px]"
                columns={[
                  { id: "a", title: "Intake", items: [{ id: "1", title: "Ada Park", meta: "$8,300", age: "2d" }, { id: "2", title: "Sam Dhillon", meta: "$15,000", age: "4d" }] },
                  { id: "b", title: "In progress", items: [{ id: "3", title: "Lee Okafor", meta: "$41,600", age: "12d" }, { id: "4", title: "Kenji Tran", meta: "$9,900", age: "31d", flag: "late" }] },
                  { id: "c", title: "Review", items: [{ id: "5", title: "Marta Alvarez", meta: "$33,200", age: "41d", flag: "late" }] },
                  { id: "d", title: "Done", items: [{ id: "6", title: "Mia Shah", meta: "$24,900", flag: "done" }, { id: "7", title: "Ola Morales", meta: "$41,600", flag: "done" }] },
                ]}
              />
            </div>
            <TrustChips
              className="self-center"
              items={[
                { icon: <Server />, strong: "Hosted in the US" },
                { icon: <ShieldCheck />, strong: "No AI training", rest: "on your data" },
                { icon: <Lock />, strong: "Open source" },
              ]}
            />
          </div>
        </PreviewScope>
      </section>

      {/* Categories */}
      <section className="cv-auto mx-auto max-w-7xl px-5 py-20">
        <div className="mb-10 flex flex-col gap-4">
          <Eyebrow index="02">The library</Eyebrow>
          <h2 className="display max-w-2xl text-4xl md:text-5xl">From a single button to a whole page.</h2>
        </div>
        <div className="grid gap-px border border-border bg-border md:grid-cols-3">
          {categories.map((c) => {
            const Demo = demos[featured[c.slug] ?? registry.find((r) => r.category === c.slug)?.name ?? ""] ?? (() => null);
            const count = registry.filter((r) => r.category === c.slug).length;
            return (
              <div key={c.slug} className="group relative flex flex-col bg-background">
                <PreviewScope className="pointer-events-none relative h-56 overflow-hidden border-b border-border">
                  <LazyMount>
                    <div
                      className={c.slug === "sections" ? "absolute inset-x-0 top-0 origin-top-left" : "flex h-full items-center justify-center"}
                      style={c.slug === "sections" ? { width: "200%", transform: "scale(0.5)" } : { zoom: 0.75 }}
                      inert
                    >
                      <Demo />
                    </div>
                  </LazyMount>
                </PreviewScope>
                <div className="flex flex-col gap-2 p-6">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-xl font-medium">{c.title}</h3>
                    <span className="label text-muted">{count} parts</span>
                  </div>
                  <p className="text-sm text-muted">{c.description}</p>
                  <span className="label mt-2 flex items-center gap-2 text-muted transition-colors group-hover:text-accent">
                    Browse <ArrowRight className="size-3" />
                  </span>
                </div>
                <Link href={`/components#${c.slug}`} className="absolute inset-0" aria-label={c.title} />
              </div>
            );
          })}
        </div>
      </section>

      {/* Method */}
      <section className="cv-auto mx-auto max-w-7xl px-5 py-20">
        <div className="mb-12 grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Eyebrow index="03">How it works</Eyebrow>
            <h2 className="display text-4xl md:text-5xl">Three steps. No package to babysit.</h2>
          </div>
          <p className="self-end text-muted">
            The library is a set of source files, not a dependency. You copy what you need into your project and it
            is yours to change. Nothing breaks when we ship an update.
          </p>
        </div>
        <ol className="grid gap-px border border-border bg-border md:grid-cols-3">
          {[
            ["Pick a theme", "Start from Soft, Shifu, Paper, Ledger or Signal. Paste its tokens into your globals.css, or install it with one command.", "/themes"],
            ["Copy a part", "Open any component, check it in your theme, and copy the file or run the shadcn command.", "/components"],
            ["Make it yours", "Change the tokens for a new look. Edit the file for a new behaviour. There is no upstream to fight.", "/docs"],
          ].map(([title, body, href], i) => (
            <li key={title} className="flex flex-col gap-10 bg-background p-6 md:p-8">
              <span className="display text-6xl text-accent">{String(i + 1).padStart(2, "0")}</span>
              <div className="mt-auto flex flex-col gap-2">
                <h3 className="text-xl font-medium">{title}</h3>
                <p className="text-sm leading-relaxed text-muted">{body}</p>
                <Link href={href} className="label mt-3 text-foreground hover:text-accent">
                  Go → 
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <BuiltByShifu index="04" />
    </>
  );
}
