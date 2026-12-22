import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { registry } from "../registry/index";
import { featuredThemes } from "../lib/themes";

test("every component has a gallery thumbnail in each featured theme (npm run thumbs)", () => {
  const expected = registry.map((e) => `${e.name}.webp`).sort();
  for (const theme of featuredThemes) {
    const files = readdirSync(join(__dirname, "../public/thumbs", theme.slug)).sort();
    assert.deepEqual(files, expected, theme.slug);
  }
});
