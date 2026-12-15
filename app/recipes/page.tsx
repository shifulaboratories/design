import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { ThemeScope } from "@/components/site/preview-theme";
import { getTheme } from "@/lib/themes";
import { recipes } from "@/registry/recipes";
import { recipeScreens } from "@/registry/recipes/screens";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/recipes");

export default function RecipesPage() {
  return (
    <>
      <PageSchema path="/recipes" />
      <PageHeader
        eyebrow={`${recipes.length} recipes`}
        title="Whole screens, one command."
        description="A recipe is a complete screen made only from library parts: a settings page, a dashboard, a landing page. Install one and you get the file plus every component it uses."
      />
      <div className="mx-auto grid max-w-7xl gap-4 px-5 py-12 md:grid-cols-2 [&>*]:min-w-0">
        {recipes.map((r) => {
          const Screen = recipeScreens[r.slug];
          return (
            <div
              key={r.slug}
              className="group relative flex flex-col border border-border transition-colors [contain-intrinsic-size:auto_420px] [content-visibility:auto] focus-within:border-foreground hover:border-foreground"
            >
              <ThemeScope theme={getTheme(r.theme)} className="pointer-events-none relative h-72 overflow-hidden border-b border-border">
                <div className="absolute inset-x-0 top-0 origin-top-left" style={{ width: "250%", transform: "scale(0.4)" }} inert>
                  <Screen />
                </div>
              </ThemeScope>
              <div className="flex items-start justify-between gap-4 p-5">
                <div className="flex flex-col gap-1.5">
                  <p className="font-medium">{r.title}</p>
                  <p className="text-sm text-muted">{r.description}</p>
                  <p className="label mt-1 text-muted">
                    {r.components.length} parts · {getTheme(r.theme).name}
                  </p>
                </div>
                <ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </div>
              {/* Overlay link: the thumbnail holds links of its own, and links can't nest. */}
              <Link href={`/recipes/${r.slug}`} className="absolute inset-0" aria-label={`${r.title} recipe`} />
            </div>
          );
        })}
      </div>
    </>
  );
}
