import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { needs } from "./helpers";
import { componentFile, demoFile, registry } from "../registry/index";
import { libsUsed, sharedLibs } from "../registry/libs";
import { itemRef } from "../lib/links";
import { clamp, damp, lerp, phase } from "../lib/motion";

// Written by `npm run registry`, which `npm test` runs first.
const item = (name: string) => JSON.parse(readFileSync(join(__dirname, "../public/r", `${name}.json`), "utf8"));

test("shared helpers are served, and exactly the components that import them depend on them", () => {
  for (const lib of sharedLibs) assert.equal(item(lib.name).files[0].path, lib.path);
  for (const e of registry) {
    const { files, registryDependencies } = item(e.name);
    const used = libsUsed(files[0].content);
    for (const lib of sharedLibs)
      assert.equal(registryDependencies.includes(itemRef(lib.name)), used.includes(lib), `${e.name} and ${lib.name}`);
  }
});

test("imports are matched to the right helpers", needs("tilt-card", "dot-wave", "silk-gradient"), () => {
  assert.deepEqual(libsUsed(item("tilt-card").files[0].content).map((l) => l.name), ["motion"]);
  assert.deepEqual(libsUsed(item("dot-wave").files[0].content).map((l) => l.name), ["motion", "backdrop"]);
  assert.deepEqual(libsUsed(item("silk-gradient").files[0].content).map((l) => l.name), ["scene", "shader"]);
});

test("each shared helper names the helpers it imports", () => {
  for (const lib of sharedLibs) {
    const imported = libsUsed(item(lib.name).files[0].content).map((l) => l.name);
    assert.deepEqual(imported, lib.needs ?? [], lib.name);
  }
});

test("shared helpers don't share a name with a component", () => {
  for (const lib of sharedLibs) assert.ok(!registry.some((e) => e.name === lib.name), lib.name);
});

test("damp lands in the same place at any frame rate", () => {
  let slow = 0;
  let fast = 0;
  for (let i = 0; i < 30; i++) slow = damp(slow, 1, 8, 1 / 30);
  for (let i = 0; i < 120; i++) fast = damp(fast, 1, 8, 1 / 120);
  assert.ok(Math.abs(slow - fast) < 1e-9);
  assert.equal(clamp(3), 1);
  assert.equal(clamp(-3, -2, 2), -2);
  assert.equal(lerp(10, 20, 0.25), 12.5);
});

test("phase() maps a stretch of a scroll scene to 0 to 1 in CSS", () => {
  assert.equal(phase(0, 0.8), "clamp(0, (var(--p) - 0) / 0.8, 1)");
  assert.equal(phase(0.5, 1), "clamp(0, (var(--p) - 0.5) / 0.5, 1)");
});

test("scroll demos carry their own scroll area, since the gallery preview doesn't scroll", () => {
  for (const e of registry) {
    const component = readFileSync(join(__dirname, "..", componentFile(e.name)), "utf8");
    if (!component.includes("--scroll-view")) continue;
    const demo = readFileSync(join(__dirname, "..", demoFile(e.name)), "utf8");
    assert.ok(demo.includes("[--scroll-view:") && demo.includes("data-thumb-scroll="), e.name);
  }
});
