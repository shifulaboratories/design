import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { registry } from "../registry/index";
import { affected, groups } from "../scripts/affected";

const before = { entries: registry, demoIndex: readFileSync("registry/demos/index.ts", "utf8") };
const hit = (...changed: string[]) => affected(registry, changed, before);

test("a component change reaches the components that import it, and no others", () => {
  const names = hit("components/ui/input.tsx");
  assert.ok(names.includes("input") && names.includes("select"));
  assert.ok(!names.includes("faq"));
  assert.deepEqual(hit("registry/demos/faq.tsx"), ["faq"]);
});

test("a shared helper reaches every component built on it", () => {
  const names = hit("lib/scene.tsx");
  assert.ok(names.includes("keyboard-3d"));
  assert.ok(names.includes("silk-gradient"), "through lib/shader.tsx");
  assert.ok(!names.includes("card"));
});

test("themes, global styles, packages, checks and unknown files reach everything", () => {
  for (const file of ["lib/themes.ts", "lib/utils.ts", "app/globals.css", "app/layout.tsx", "package-lock.json", "scripts/a11y.ts", ".github/workflows/ci.yml", "something-new.json"])
    assert.equal(hit(file).length, registry.length, file);
});

test("site pages, docs and thumbnails reach no component", () => {
  assert.deepEqual(hit("app/page.tsx", "components/site/home/studio.tsx", "README.md", "public/thumbs/soft/button.webp"), []);
});

test("the page around the preview is checked on one component", () => {
  assert.deepEqual(hit("components/site/site-header.tsx"), ["button"]);
});

test("demo art reaches the components that show it", () => {
  const names = hit("public/heroes/terrace.webp");
  assert.ok(names.length > 0 && names.length < 30 && !names.includes("button"));
});

test("registry edits reach only the entries that changed", () => {
  const entries = registry.map((e) => (e.name === "hero" ? { ...e, layout: undefined } : e));
  assert.deepEqual(affected(registry, ["registry/index.ts"], { ...before, entries }), ["hero"]);
  const demoIndex = before.demoIndex.replace(/^.*import\("\.\/faq"\).*\n/m, "");
  assert.notEqual(demoIndex, before.demoIndex);
  assert.deepEqual(affected(registry, ["registry/demos/index.ts"], { ...before, demoIndex }), []);
});

test("groups cover every component once, and the site pages always run", () => {
  const all = registry.map((e) => e.name);
  const split = groups(all);
  assert.deepEqual(split.flatMap((g) => g.components.split(",")).sort(), [...all].sort());
  assert.equal(split.filter((g) => g.pages).length, 1);
  assert.deepEqual(groups([]), [{ group: 1, of: 1, pages: true, components: "" }]);
});
