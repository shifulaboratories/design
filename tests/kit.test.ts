import { test } from "node:test";
import assert from "node:assert/strict";
import { allComponents } from "../registry";
import { movedTo, removed } from "../registry/moved";
import { emptyKit, rankComponents, sanitizeKit } from "../lib/kit";
import { needs } from "./helpers";

const kit = (over: Partial<ReturnType<typeof emptyKit>>) => ({ ...emptyKit(), ...over });

test("text relevance finds the obvious component", needs("pricing", "stat-card"), () => {
  assert.equal(rankComponents("pricing plans")[0].entry.name, "pricing");
  assert.equal(rankComponents("kpi metric")[0].entry.name, "stat-card");
});

test("a favourite wins a close call but not a clear mismatch", needs("testimonial-wall", "logo-cloud", "switch"), () => {
  const base = rankComponents("social proof").map((r) => r.entry.name);
  const fav = base.find((n, i) => i > 0)!;
  const boosted = rankComponents("social proof", kit({ favorites: [fav] }));
  assert.equal(boosted[0].entry.name, fav);
  assert.ok(boosted[0].reasons.includes("favourited"));
  // An unrelated favourite does not show up for a query it does not match.
  const unrelated = rankComponents("pricing", kit({ favorites: ["switch"] }));
  assert.ok(!unrelated.some((r) => r.entry.name === "switch"));
});

test("notes boost and are searchable", needs("navbar"), () => {
  const r = rankComponents("zebra", kit({ notes: { navbar: "always use the zebra-striped variant" } }));
  assert.equal(r[0].entry.name, "navbar");
  assert.equal(r[0].note, "always use the zebra-striped variant");
});

test("empty query lists everything in preference order", needs("faq", "hero"), () => {
  const r = rankComponents("", kit({ favorites: ["faq", "hero"] }));
  assert.deepEqual(r.slice(0, 2).map((x) => x.entry.name), ["faq", "hero"]);
});

test("saved picks follow components that were folded into another", needs("hero", "stat-card"), () => {
  const k = sanitizeKit({ favorites: ["split-hero", "hero", "steps"], notes: { "metric-tile": "use segments" } });
  assert.deepEqual(k.favorites, ["hero"]);
  assert.deepEqual(k.notes, { "stat-card": "use segments" });
});

test("moved and removed names match the registry", () => {
  const names = new Set(allComponents.map((e) => e.name));
  for (const [from, to] of Object.entries(movedTo)) assert.ok(!names.has(from) && names.has(to), `${from} → ${to}`);
  for (const n of removed) assert.ok(!names.has(n) && !movedTo[n], n);
});

test("sanitizeKit drops unknown names and caps notes", needs("hero", "faq"), () => {
  const k = sanitizeKit({
    favorites: ["hero", "nope", "hero", 3],
    themes: ["soft", "made-up"],
    notes: { hero: "x".repeat(900), nope: "hi", faq: "  " },
    updatedAt: "yesterday",
  });
  assert.deepEqual(k.favorites, ["hero"]);
  assert.deepEqual(k.themes, ["soft"]);
  assert.equal(k.notes.hero.length, 500);
  assert.ok(!("nope" in k.notes) && !("faq" in k.notes));
  assert.equal(k.updatedAt, 0);
});
