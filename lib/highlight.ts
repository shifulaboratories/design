import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { ownTheme } from "@/lib/themes";

/**
 * Syntax-highlights code for the site's code panels, in dark or light colours to match its theme.
 * Vesper dims comments to a translucent grey that fails WCAG contrast,
 * so they are lifted to a solid grey that passes 4.5:1.
 *
 * Only the languages the site uses are loaded (and the JavaScript regex
 * engine instead of WASM), which keeps the Cloudflare Worker bundle small.
 */
const light = ownTheme.mode === "light";
let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighterCore({
    themes: [light ? import("shiki/themes/github-light-default.mjs") : import("shiki/themes/vesper.mjs")],
    langs: [
      import("shiki/langs/tsx.mjs"),
      import("shiki/langs/typescript.mjs"),
      import("shiki/langs/bash.mjs"),
      import("shiki/langs/json.mjs"),
      import("shiki/langs/css.mjs"),
    ],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

export async function highlight(code: string, lang = "tsx") {
  const hl = await getHighlighter();
  const known = hl.getLoadedLanguages().includes(lang) ? lang : "text";
  const html = hl.codeToHtml(code, { lang: known, theme: light ? "github-light-default" : "vesper" });
  return html.replaceAll("color:#8B8B8B94", "color:#8B8B8B");
}
