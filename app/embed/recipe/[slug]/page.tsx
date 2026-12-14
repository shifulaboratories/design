import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmbedScope } from "@/components/site/embed-scope";
import { getRecipe, recipes } from "@/registry/recipes";
import { recipeScreens } from "@/registry/recipes/screens";

/** A recipe alone, for the phone-width iframe on its page. */

export const dynamicParams = false;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export function generateStaticParams() {
  return recipes.map((r) => ({ slug: r.slug }));
}

export default async function RecipeEmbedPage(props: PageProps<"/embed/recipe/[slug]">) {
  const { slug } = await props.params;
  if (!getRecipe(slug)) notFound();
  const Screen = recipeScreens[slug];
  return (
    <EmbedScope layout="full">
      <Screen />
    </EmbedScope>
  );
}
