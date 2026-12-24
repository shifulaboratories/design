import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { allComponents } from "../registry/index";
import { nearly, search } from "../lib/search";
import { buildSearchIndex } from "../lib/search-index";
import { filterTags } from "../lib/tags";
import { featuredThemes } from "../lib/themes";
import { needs } from "./helpers";

const items = buildSearchIndex().filter((i) => i.kind === "component");
const names = (q: string) => search(items, q).map((i) => i.href.split("/").pop());

test("the best match comes first", needs("dock", "button", "black-hole"), () => {
  assert.equal(names("dock")[0], "dock");
  assert.equal(names("button")[0], "button");
  assert.equal(names("black hole")[0], "black-hole");
});

test("every word has to match", needs("cover-flow"), () => {
  assert.ok(names("3d carousel").includes("cover-flow"));
  assert.ok(!names("3d carousel").includes("badge"));
  assert.deepEqual(names("zzzz"), []);
});

test("words match from their start, so art doesn't find chart", () => {
  assert.ok(!names("art").includes("bar-chart"));
});

test("other names and small typos still find it", needs("dialog", "folding-loader", "date-picker", "confetti-burst"), () => {
  assert.ok(names("popup").includes("dialog"));
  assert.ok(names("spinner").includes("folding-loader"));
  assert.ok(names("calender").includes("date-picker"));
  assert.ok(names("confeti").includes("confetti-burst"));
  assert.ok(nearly("carosuel", "carousel") && !nearly("dock", "card"));
});

test("every filter tag is used", () => {
  for (const tag of filterTags) assert.ok(allComponents.some((e) => e.tags?.includes(tag)), tag);
});

test("clips and preview scripts belong to a component, and a clip exists in every featured theme", () => {
  const known = new Set(allComponents.map((e) => e.name));
  const root = join(__dirname, "..");
  for (const file of readdirSync(join(root, "registry/previews"))) assert.ok(known.has(file.replace(".json", "")), file);
  const [first, ...rest] = featuredThemes.map((t) => {
    const dir = join(root, "public/clips", t.slug);
    return existsSync(dir) ? readdirSync(dir).sort() : [];
  });
  for (const file of first) assert.ok(known.has(file.replace(".webm", "")), file);
  for (const files of rest) assert.deepEqual(files, first);
});
