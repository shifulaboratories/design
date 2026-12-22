"use client";

import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AgentConnect } from "./agent-connect";
import { FavoriteButton, useKit } from "./kit";

type Item = { name: string; title: string; description: string; category: string };
type ThemeItem = { slug: string; name: string; tagline: string };

function Section({ n, title, aside, children }: { n: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <h2 className="text-xl font-medium">
          <span className="label mr-3 text-accent">{n}</span>
          {title}
        </h2>
        {aside && <p className="label text-muted">{aside}</p>}
      </div>
      {children}
    </section>
  );
}

export function KitView({ components, themes }: { components: Item[]; themes: ThemeItem[] }) {
  const k = useKit();
  const byName = new Map(components.map((c) => [c.name, c]));
  const favs = k.kit.favorites.map((n) => byName.get(n)).filter((c): c is Item => !!c);
  const noted = Object.keys(k.kit.notes).filter((n) => !k.kit.favorites.includes(n) && byName.has(n));
  // Reserve the page's height while the kit loads from storage, so the footer doesn't jump.
  if (!k.ready)
    return (
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-5 px-5 py-14" aria-busy="true">
        <span className="sr-only">Loading your kit…</span>
        <div className="h-8 w-48 animate-pulse bg-surface motion-reduce:animate-none" />
        <div className="h-40 animate-pulse bg-surface motion-reduce:animate-none" />
        <div className="h-40 animate-pulse bg-surface motion-reduce:animate-none" />
      </div>
    );

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 py-14">
      <Section n="01" title="Components" aside={`${favs.length} saved`}>
        {favs.length || noted.length ? (
          <ul className="grid gap-px border border-border bg-border md:grid-cols-2">
            {[...favs, ...noted.map((n) => byName.get(n)!)].map((c) => (
              <li key={c.name} className="flex items-start gap-4 bg-background p-4">
                <FavoriteButton name={c.name} label={c.title} />
                <div className="min-w-0 flex-1">
                  <Link href={`/components/${c.name}`} className="text-sm font-medium hover:text-accent">
                    {c.title}
                  </Link>
                  <p className="label mt-0.5 text-muted">{c.category}</p>
                  {k.kit.notes[c.name] ? (
                    <p className="mt-2 border-l-2 border-accent pl-3 text-sm text-muted">{k.kit.notes[c.name]}</p>
                  ) : (
                    <p className="mt-2 text-xs text-muted">{c.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border border-dashed border-border p-6 text-sm text-muted">
            Nothing saved yet. Tap the heart on any card in{" "}
            <Link href="/components" className="underline decoration-border underline-offset-4 hover:text-accent">
              Components
            </Link>
            , or leave a note on a component&apos;s page.
          </p>
        )}
      </Section>

      <Section n="02" title="Themes" aside={k.kit.themes[0] ? `Agents default to ${k.kit.themes[0]}` : "Agents default to soft"}>
        <div role="radiogroup" aria-label="Default theme for agents" className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {themes.map((t) => {
            const isDefault = k.kit.themes[0] === t.slug;
            return (
              <div key={t.slug} className="flex items-center gap-3 bg-background p-4">
                <FavoriteButton name={t.slug} kind="theme" label={`the ${t.name} theme`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted">{t.tagline}</p>
                </div>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isDefault}
                  onClick={() => k.setDefaultTheme(t.slug)}
                  className={cn(
                    "label h-8 border px-3 transition-colors",
                    isDefault ? "border-accent text-accent" : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {isDefault ? "Default" : "Make default"}
                </button>
              </div>
            );
          })}
        </div>
      </Section>

      <Section n="03" title="Connect an agent" aside={k.agentKey ? `Sync: ${k.sync}` : "Optional"}>
        <AgentConnect />
      </Section>

      {(favs.length > 0 || noted.length > 0 || k.kit.themes.length > 0) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => confirm("Clear every favourite and note in your kit?") && k.clearKit()}
            className="label inline-flex items-center gap-1.5 text-muted hover:text-danger"
          >
            <X className="size-3" /> Clear kit
          </button>
        </div>
      )}
    </div>
  );
}
