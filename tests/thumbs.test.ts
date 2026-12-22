import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { registry } from "../registry/index";
import { featuredThemes } from "../lib/themes";
import { templates } from "../registry/templates";
import { recipes } from "../registry/recipes/index";

test("every component has a gallery thumbnail in each featured theme (npm run thumbs)", () => {
  const expected = registry.map((e) => `${e.name}.webp`).sort();
  for (const theme of featuredThemes) {
    const files = readdirSync(join(__dirname, "../public/thumbs", theme.slug)).sort();
    assert.deepEqual(files, expected, theme.slug);
  }
});

test("every example has a card image (npm run thumbs -- examples)", () => {
  const expected = [...templates, ...recipes].map((e) => `${e.slug}.webp`).sort();
  assert.deepEqual(readdirSync(join(__dirname, "../public/thumbs/examples")).sort(), expected);
});
