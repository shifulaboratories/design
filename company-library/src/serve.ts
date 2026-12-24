/** How the library hands things out: shadcn registry files, stylesheets and what a preview needs. */
import { fontsOf, NEUTRAL, toCss } from "./shape";
import type { Library } from "./store";
import type { File, Item, Settings, StyleData } from "./types";

const SCHEMA = "https://ui.shadcn.com/schema/registry-item.json";
export const CN = `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`;

/** A public library's parts are named by address, which needs no setup. The shadcn CLI only signs in for @slug names. */
export const itemRef = (s: Settings, origin: string, name: string) => (s.visibility === "public" ? `${origin}/r/${name}.json` : `@${s.slug}/${name}`);
export const installCommand = (s: Settings, origin: string, names: string[]) => `npx shadcn@latest add ${names.map((n) => itemRef(s, origin, n)).join(" ")}`;
/** What goes in components.json once, before installing from a private library. */
export const registryConfig = (s: Settings, origin: string) =>
  JSON.stringify({ registries: { [`@${s.slug}`]: { url: `${origin}/r/{name}.json`, headers: { Authorization: "Bearer ${LIBRARY_KEY}" } } } }, null, 2);

/** Code that came from somewhere else says so at the top, wherever it is copied to. */
export function credited(item: Item<"component">): File[] {
  if (!item.source) return item.data.files;
  const line = `// From ${item.source}${item.license ? ` (${item.license})` : " (licence not checked)"}\n`;
  return item.data.files.map((f) => (/\.(tsx?|jsx?)$/.test(f.path) && !f.content.startsWith("// From ") ? { ...f, content: line + f.content } : f));
}

const needsCn = (files: File[]) => files.some((f) => /["']@\/lib\/utils["']/.test(f.content));

export function registryItem(item: Item, s: Settings, origin: string) {
  const base = { $schema: SCHEMA, name: item.name, title: item.title, description: item.description };
  if (item.kind === "component") {
    const { data } = item;
    return {
      ...base,
      type: data.type,
      dependencies: data.npm,
      registryDependencies: [...(needsCn(data.files) ? ["utils"] : []), ...data.uses].map((n) => itemRef(s, origin, n)),
      files: credited(item),
      cssVars: data.cssVars,
      css: data.css,
      meta: { tags: item.tags, useWhen: data.when, example: data.example, source: item.source, license: item.license },
    };
  }
  if (item.kind === "style") return { ...base, type: "registry:theme", cssVars: item.data.cssVars, css: item.data.css };
  return null;
}

export const utilsItem = {
  $schema: SCHEMA,
  name: "utils",
  type: "registry:lib",
  title: "cn() helper",
  dependencies: ["clsx", "tailwind-merge"],
  files: [{ path: "lib/utils.ts", type: "registry:lib", content: CN }],
};

export const fontLink = (fonts: string[]) =>
  fonts.length ? `https://fonts.googleapis.com/css2?${fonts.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700`).join("&")}&display=swap` : null;

/** Everything the preview page needs to draw a component. */
export async function previewOf(library: Library, name: string, styleName?: string) {
  const item = await library.get(name);
  const style = item.kind === "style" ? item : await library.style(styleName);
  const css = [toCss(style?.data.cssVars ?? NEUTRAL, style?.data.css)];
  const fonts = style ? fontsOf(style.data) : [];
  if (item.kind !== "component") return { name, files: [], css: css.filter(Boolean).join("\n\n"), fonts: fontLink(fonts), example: null };
  const parts = await library.withParts([name]);
  // The company's style goes last, so it wins over colours a component brought along.
  const brought = parts.map((p) => toCss(p.data.cssVars, p.data.css)).filter(Boolean);
  // A demo may use parts of the library that the component itself doesn't.
  const shown = (item.data.example?.match(/@\/components\/ui\/([\w-]+)/g) ?? []).map((m) => m.split("/").at(-1)!).filter((n) => !parts.some((p) => p.name === n));
  const extra = shown.length ? await library.withParts(shown) : [];
  return {
    name,
    files: [...extra, ...parts].flatMap((p) => p.data.files.map(({ path, content }) => ({ path, content }))),
    entry: item.data.files[0]?.path,
    example: item.data.example ?? null,
    css: [...brought, ...css.filter(Boolean)].join("\n\n"),
    fonts: fontLink(fonts),
  };
}

export function styleText(style: Item<"style">): string {
  const fonts = fontsOf(style.data);
  const data: StyleData = style.data;
  return [
    `# Style: ${style.title} (${style.name})`,
    style.description,
    fonts.length ? `Fonts: ${fonts.join(", ")}. Load them with next/font/google, or with <link rel="stylesheet" href="${fontLink(fonts)}">.` : "",
    data.rules ? `\n## How to use it\n${data.rules}` : "",
    `\n## Add to the global stylesheet, after @import "tailwindcss";\n\`\`\`css\n${toCss(data.cssVars, data.css)}\n\`\`\``,
  ]
    .filter(Boolean)
    .join("\n");
}
