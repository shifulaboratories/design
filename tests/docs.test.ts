import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allComponents, registry } from "../registry/index";
import { a11yGuidance, relatedComponents, type ComponentDocs } from "../lib/component-docs";
import { parseHeader, a11yFacts } from "../scripts/extract-docs";
import { settings } from "../lib/settings";
import { needs } from "./helpers";

// Written by `npm run registry`, which `npm test` runs first.
const ROOT = join(__dirname, "..");
const docs = JSON.parse(readFileSync(join(ROOT, "registry/__generated__/docs.json"), "utf8")) as Record<string, ComponentDocs>;

test("every component has docs with at least one exported component and a usage example", () => {
  for (const e of registry) {
    const d = docs[e.name];
    assert.ok(d, `${e.name}: no docs`);
    assert.ok(d.exports.length, `${e.name}: no exported component found`);
    assert.ok(d.usageCode?.includes(`<${d.exports[0].name}`) || d.usageCode?.includes(d.exports[0].name), `${e.name}: usage does not use ${d.exports[0].name}`);
    assert.ok(d.usageHtml, `${e.name}: usage not highlighted`);
    for (const x of d.exports)
      assert.ok(x.props.length || x.inherits?.length, `${e.name}: <${x.name}> has neither props nor inherited props`);
  }
});

test("props carry types, defaults and JSDoc", needs("stat-card", "button"), () => {
  const tone = docs["stat-card"].exports[0].props.find((p) => p.name === "tone")!;
  assert.equal(tone.required, false);
  assert.equal(tone.default, '"accent"');
  assert.match(tone.type, /'warning'/);
  const marker = docs["stat-card"].exports.find((x) => x.name === "MetricTile")!.props.find((p) => p.name === "marker")!;
  assert.match(marker.description ?? "", /marker tick/);
  assert.deepEqual(docs.button.exports[0].inherits, ["React.ButtonHTMLAttributes<HTMLButtonElement>"]);
  assert.ok(docs.button.helpers.includes("buttonVariants"));
});

test("hand-written accessibility guidance only names real components", () => {
  for (const name of Object.keys(a11yGuidance)) assert.ok(allComponents.some((e) => e.name === name), name);
});

test("header parsing and accessibility facts", () => {
  const h = parseHeader('/**\n * Foo: does a thing.\n *\n * Use when: you need it.\n *\n * Usage:\n * ```tsx\n * <Foo />\n * ```\n */\nimport x from "y";');
  assert.deepEqual(h, { summary: "Does a thing.", useWhen: "you need it.", usage: "<Foo />" });
  const f = a11yFacts(`<div role="tablist" onKeyDown={k} aria-selected>{{ ArrowLeft: 1, Home: 0 }}</div>`);
  assert.ok(f.some((x) => x.includes("`tablist`")));
  assert.ok(f.some((x) => x.includes("ArrowLeft, Home")));
});

test("related components never include the component itself", () => {
  for (const e of registry) {
    const r = relatedComponents(e.name);
    assert.ok(![...r.uses, ...r.usedBy, ...r.similar].some((x) => x.name === e.name), e.name);
  }
});

test("related components say what is built on them", needs("progress", "stat-card"), () => {
  assert.ok(relatedComponents("progress").usedBy.some((e) => e.name === "stat-card"));
});

test("llms-full.txt documents every component", () => {
  const full = readFileSync(join(ROOT, "public/llms-full.txt"), "utf8");
  assert.ok(full.startsWith(`# ${settings.name}: component docs\n\n> `));
  for (const e of registry) assert.ok(full.includes(`(\`${e.name}\`)`), `llms-full.txt misses ${e.name}`);
});
