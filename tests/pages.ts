import { existsSync } from "node:fs";
import { registry } from "../registry/index";
import { recipes } from "../registry/recipes/index";
import { templates } from "../registry/templates";

const examples = [...templates, ...recipes].map((e) => e.slug);

/** False for the page of a component or example that company/settings.ts turns off. */
export function isServed(path: string) {
  const [, section, slug] = path.split("/");
  if (section === "examples") return slug ? examples.includes(slug) : examples.length > 0;
  if (section === "components" && slug) return registry.some((e) => e.name === slug);
  // Trial home pages come and go.
  if (section.startsWith("test")) return existsSync(`app/${section}/page.tsx`);
  return true;
}
