import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fluidTokens } from "../lib/fluid";

const root = join(__dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const files = (dir: string) => readdirSync(join(root, dir)).filter((f) => f.endsWith(".tsx")).map((f) => `${dir}/${f}`);

test("app/globals.css carries the fluid tokens from lib/fluid.ts", () => {
  const css = read("app/globals.css");
  for (const [name, value] of Object.entries(fluidTokens)) assert.ok(css.includes(`--${name}: ${value};`), `--${name}`);
});

test("components and demos size themselves by their container, not the window", () => {
  // sm: md: lg: and friends as classes, and sizes measured in vw.
  const windowSized = /(?<=[\s"'`:])(?:max-)?(?:sm|md|lg|xl|2xl):(?=[a-z[!*-])[^\s"'`]+|(?<=[\s"'`:])(?:text|h|p|px|py|gap)-\[[^\]]*\dvw[^\]]*\]/g;
  for (const file of [...files("components/ui"), ...files("registry/demos")]) {
    const found = read(file).match(windowSized) ?? [];
    assert.deepEqual(found, [], `${file}: use @container with @md: and the fluid tokens instead`);
  }
});

test("a component that uses container variants has a container", () => {
  for (const file of files("components/ui")) {
    const source = read(file);
    if (/[\s"'`]@(?:max-)?(?:\d?x[sl]|sm|md|lg):/.test(source)) assert.match(source, /@container|<(?:Shader|Backdrop)/, file);
  }
});

test("no element queries its own width", () => {
  // An element's own @container doesn't count for its own classes: those look further up, and find nothing.
  // Inside another container is fine, so nested ones are listed here.
  const NESTED = ["components/ui/media-expansion-hero.tsx"];
  const variant = /(?:^|\s)@(?:max-)?(?:\d?x[sl]|sm|md|lg|\[[^\]]+\]):/;
  for (const file of [...files("components/ui"), ...files("registry/demos"), "lib/scene.tsx", "lib/shader.tsx", "lib/backdrop.tsx"]) {
    if (NESTED.includes(file)) continue;
    const own = [...read(file).matchAll(/"([^"\n]*@container[^"\n]*)"/g)].map((m) => m[1]).filter((c) => variant.test(c));
    assert.deepEqual(own, [], file);
  }
});
