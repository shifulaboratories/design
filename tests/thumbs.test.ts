import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { allComponents, registry } from "../registry/index";
import { featuredThemes } from "../lib/themes";
import { templates } from "../registry/templates";
import { recipes } from "../registry/recipes/index";

test("every component has a gallery thumbnail in each featured theme (npm run thumbs)", () => {
  const known = new Set(allComponents.map((e) => `${e.name}.webp`));
  for (const theme of featuredThemes) {
    const files = readdirSync(join(__dirname, "../public/thumbs", theme.slug));
    assert.deepEqual(registry.map((e) => `${e.name}.webp`).filter((f) => !files.includes(f)), [], `missing in ${theme.slug}`);
    assert.deepEqual(files.filter((f) => !known.has(f)), [], `left over in ${theme.slug}`);
  }
});

test("every example has a card image (npm run thumbs -- examples)", () => {
  const files = readdirSync(join(__dirname, "../public/thumbs/examples"));
  for (const e of [...templates, ...recipes]) assert.ok(files.includes(`${e.slug}.webp`), e.slug);
});
