import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ComponentPreview } from "@/components/site/component-preview";
import { UseActions } from "@/components/site/use-actions";
import { installCommand, recipePrompt } from "@/lib/links";
import { getEntry } from "@/registry";
import { getRecipe, recipes } from "@/registry/recipes";
import { recipeScreens } from "@/registry/recipes/screens";
import sources from "@/registry/__generated__/recipes.json";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return recipes.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata(props: PageProps<"/recipes/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const recipe = getRecipe(slug);
  return recipe ? pageMetadata(`/recipes/${recipe.slug}`) : {};
}

export default async function RecipePage(props: PageProps<"/recipes/[slug]">) {
  const { slug } = await props.params;
  const recipe = getRecipe(slug);
  if (!recipe) notFound();
  const Screen = recipeScreens[slug];
  const src = (sources as Record<string, { source: string; sourceHtml: string }>)[slug];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <PageSchema path={`/recipes/${slug}`} />
      <Link href="/recipes" className="label flex items-center gap-2 text-muted hover:text-foreground">
        <ArrowLeft className="size-3" /> All recipes
      </Link>
      <div className="mt-8 mb-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <Eyebrow>Recipe</Eyebrow>
          <h1 className="display text-4xl wrap-break-word sm:text-5xl md:text-6xl">{recipe.title}</h1>
          <p className="max-w-xl text-muted">{recipe.description}</p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Parts used">
            {recipe.components.map((name) => (
              <li key={name}>
                <Link
                  href={`/components/${name}`}
                  className="label inline-flex h-7 items-center border border-border px-2.5 text-muted transition-colors hover:border-foreground hover:text-foreground"
                >
                  {getEntry(name)?.title ?? name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <UseActions
          command={installCommand([`recipe-${recipe.slug}`])}
          code={src.source}
          prompt={recipePrompt(recipe)}
          v0Name={`recipe-${recipe.slug}`}
        />
      </div>

      <ComponentPreview
        name={`recipe-${recipe.slug}`}
        layout="full"
        source={src.source}
        sourceHtml={src.sourceHtml}
        embedPath={`/embed/recipe/${recipe.slug}`}
        initialTheme={recipe.theme}
        codeLabel="Code"
        minHeight={560}
      >
        <Screen />
      </ComponentPreview>
      <p className="mt-4 text-xs text-muted">
        The install command adds <code className="font-mono">components/recipes/{recipe.slug}.tsx</code> and every part it uses.
        Render it on any route and swap in your own data.
      </p>
    </div>
  );
}
