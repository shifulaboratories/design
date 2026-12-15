import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Command, CopyButton } from "@/components/site/copy-button";
import { PageHeader } from "@/components/site/page-header";
import { FavoriteButton } from "@/components/site/kit";
import { ThemeScope } from "@/components/site/preview-theme";
import { portable, themes, themeToCss } from "@/lib/themes";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/themes");

const colorKeys = [
  "background",
  "surface",
  "surface-2",
  "foreground",
  "muted",
  "border",
  "primary",
  "accent",
  "success",
  "warning",
  "danger",
] as const;

export default function ThemesPage() {
  return (
    <>
      <PageSchema path="/themes" />
      <PageHeader
        eyebrow={`${themes.length} themes`}
        title="Tokens first. Components follow."
        description="A theme is a short list of CSS variables: colours, radius, shadow, three fonts and how labels are set. Paste one into your globals.css and every component in the library takes on that look."
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 py-14">
        {themes.map((theme, i) => (
          <section key={theme.slug} id={theme.slug} className={`scroll-mt-24 border border-border ${i > 0 ? "cv-auto" : ""}`}>
            <div className="grid gap-px bg-border lg:grid-cols-[1fr_1.3fr] [&>*]:min-w-0">
              <div className="flex flex-col gap-5 bg-background p-6 md:p-8">
                <p className="label text-muted">
                  <span className="text-accent">{String(i + 1).padStart(2, "0")}</span> · {theme.tagline}
                </p>
                <div className="flex items-start justify-between gap-4">
                  <h2 className="display text-5xl">{theme.name}</h2>
                  <FavoriteButton name={theme.slug} kind="theme" label={`the ${theme.name} theme`} />
                </div>
                <p className="text-sm leading-relaxed text-muted">{theme.description}</p>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="label text-muted">Mode</dt>
                    <dd className="mt-1 capitalize">{theme.mode}</dd>
                  </div>
                  <div>
                    <dt className="label text-muted">Radius</dt>
                    <dd className="mt-1 font-mono">{theme.tokens.radius}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="label text-muted">Fonts</dt>
                    <dd className="mt-1">
                      {theme.fonts.map((f) => (
                        <span key={f.name} className="mr-4 inline-block">
                          {f.name} <span className="text-muted">· {f.role}</span>
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-col gap-3">
                  <Command value={`npx shadcn@latest add https://design.shifulab.com/r/theme-${theme.slug}.json`} />
                  <CopyButton value={themeToCss(theme)} label="Copy CSS" className="self-start" />
                </div>
              </div>
              <ThemeScope theme={theme} className="flex flex-col gap-6 p-6 md:p-8">
                <div className="flex flex-col gap-2">
                  <p className="label text-muted">Specimen</p>
                  <p className="display text-5xl">Know the trade.</p>
                  <p className="max-w-md text-sm text-muted">
                    Most of what looks complicated is just badly packaged. Untangle it, put it in order, ship.
                  </p>
                </div>
                <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
                  {colorKeys.map((k) => (
                    <div key={k} className="flex flex-col gap-1.5">
                      <span
                        className="aspect-square rounded-ui border border-border"
                        style={{ background: `var(--${k})` }}
                        title={`--${k}: ${portable(theme.tokens[k])}`}
                      />
                      <span className="truncate font-mono text-[9px] text-muted">{k}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm">Primary</Button>
                  <Button size="sm" variant="accent">Accent</Button>
                  <Button size="sm" variant="outline">Outline</Button>
                  <Badge tone="success" dot>Live</Badge>
                  <Badge tone="warning">41 days</Badge>
                </div>
                <div className="grid gap-4 rounded-ui border border-border bg-surface p-4 shadow-ui sm:grid-cols-2">
                  <Field label="Email">
                    <Input placeholder="you@company.com" />
                  </Field>
                  <div className="flex flex-col justify-end gap-3">
                    <Progress value={68} label="Storage used" />
                    <Progress value={50} tone="success" segments={8} label="Setup steps done" />
                  </div>
                </div>
              </ThemeScope>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
