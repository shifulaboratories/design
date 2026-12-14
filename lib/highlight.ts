import { codeToHtml } from "shiki";

/**
 * Syntax-highlights code for the site's dark code panels (#101010).
 * Vesper dims comments to a translucent grey that fails WCAG contrast,
 * so they are lifted to a solid grey that passes 4.5:1.
 */
export async function highlight(code: string, lang = "tsx") {
  const html = await codeToHtml(code, { lang, theme: "vesper" });
  return html.replaceAll("color:#8B8B8B94", "color:#8B8B8B");
}
