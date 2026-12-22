/**
 * Examples: every whole page or screen built only from library components.
 * Starter kits (registry/templates.ts) and screens (registry/recipes) keep their
 * own registry items, so install commands and the CLI don't change. The site
 * shows them together on /examples.
 */
import type { ComponentType } from "react";
import { templates, templateTarget } from "@/registry/templates";
import { templatePages } from "@/registry/templates/index";
import { recipes } from "@/registry/recipes/index";
import { recipeScreens } from "@/registry/recipes/screens";

export type Example = {
  slug: string;
  title: string;
  /** One line for cards. */
  tagline: string;
  description: string;
  theme: string;
  components: string[];
  /** "app" renders in a window frame, "site" full width. */
  frame: "app" | "site";
  /** Shown in the preview's address bar. */
  url: string;
  /** Registry item the install command adds. */
  item: string;
  /** Where the install command writes the file. */
  target: string;
  /** Starter kits install their theme too; screens don't. */
  installsTheme: boolean;
  tags: string[];
};

export const examples: Example[] = [
  ...templates.map(
    (t): Example => ({
      slug: t.slug,
      title: t.title,
      tagline: t.tagline,
      description: t.description,
      theme: t.theme,
      components: t.components,
      frame: t.kind,
      url: `yourdomain.com/${t.route}`,
      item: `template-${t.slug}`,
      target: templateTarget(t),
      installsTheme: true,
      tags: t.tags,
    }),
  ),
  ...recipes.map(
    (r): Example => ({
      slug: r.slug,
      title: r.title,
      tagline: r.description,
      description: r.description,
      theme: r.theme,
      components: r.components,
      frame: r.slug === "landing-page" ? "site" : "app",
      url: `yourdomain.com/${r.slug === "landing-page" ? "" : r.slug}`,
      item: `recipe-${r.slug}`,
      target: `components/recipes/${r.slug}.tsx`,
      installsTheme: false,
      tags: r.tags,
    }),
  ),
];

export const getExample = (slug: string) => examples.find((e) => e.slug === slug);

/** The live page or screen for an example. */
export const examplePages: Record<string, ComponentType> = { ...recipeScreens, ...templatePages };
