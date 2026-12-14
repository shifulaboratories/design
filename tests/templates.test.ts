import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getEntry } from "../registry";
import { templates } from "../registry/templates";
import { getTheme } from "../lib/themes";

test("each starter kit imports exactly the components it lists, and they all exist", () => {
  for (const t of templates) {
    const src = readFileSync(join(__dirname, "../registry/templates", `${t.slug}.tsx`), "utf8");
    const imported = [...src.matchAll(/from "@\/components\/ui\/([\w-]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(imported, [...t.components].sort(), t.slug);
    for (const c of t.components) assert.ok(getEntry(c), `${t.slug} uses unknown component ${c}`);
    assert.equal(getTheme(t.theme).slug, t.theme, `${t.slug} theme ${t.theme} exists`);
    assert.doesNotMatch(src, /from "@\/(components\/site|lib\/(?!utils))/, `${t.slug} only imports library parts`);
  }
});
