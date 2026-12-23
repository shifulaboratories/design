import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { settings } from "../lib/settings";
import { enabled } from "../registry/enabled";

const library = [{ name: "button" }, { name: "input" }, { name: "auth-form", registryDependencies: ["button", "input"] }, { name: "card" }];
const names = (list: { name: string }[]) => list.map((e) => e.name);

test("every component is on unless the settings say otherwise", () => {
  assert.deepEqual(names(enabled(library, [])), ["button", "input", "auth-form", "card"]);
  assert.deepEqual(names(enabled(library, [], { off: ["card"] })), ["button", "input", "auth-form"]);
});

test("a short list keeps the company's own components", () => {
  assert.deepEqual(names(enabled(library, [{ name: "acme-card" }], { only: ["button"] })), ["button", "acme-card"]);
  assert.deepEqual(names(enabled(library, [{ name: "acme-card" }], { only: ["button"], off: ["acme-card"] })), ["button"]);
});

test("turning off something that is needed says what needs it", () => {
  assert.throws(() => enabled(library, [], { off: ["input"] }), /"input" is used by "auth-form"/);
  assert.throws(() => enabled(library, [{ name: "acme-card", registryDependencies: ["card"] }], { only: ["button"] }), /"card" is used by "acme-card"/);
});

test("names that don't exist or repeat a library name are caught", () => {
  assert.throws(() => enabled(library, [], { off: ["buton"] }), /don't exist: "buton"/);
  assert.throws(() => enabled(library, [{ name: "card" }]), /reuses library names: "card"/);
});

test("the settings have a clean address and slug, and hosting points at the same address", () => {
  assert.equal(new URL(settings.url).origin, settings.url);
  assert.match(settings.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  const host = /"pattern": "([^"]+)"/.exec(readFileSync(join(__dirname, "../wrangler.jsonc"), "utf8"))?.[1];
  if (host) assert.equal(host, new URL(settings.url).host, "wrangler.jsonc and company/settings.ts disagree");
});

test("sign-in headers never hold a secret, only the name of an environment variable", () => {
  for (const [header, value] of Object.entries(settings.accessHeaders ?? {})) assert.match(value, /\$\{[A-Z0-9_]+\}/, header);
});
