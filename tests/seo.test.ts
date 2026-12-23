import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { registry } from "../registry";
import { examples } from "../lib/examples";
import { getSeoPage, jsonLdFor, ogImagePath, pageMetadata, seoPages } from "../lib/seo";

const APP = join(__dirname, "../app");
/** Routes that are deliberately not indexed. */
const UNINDEXED = [/^\/embed\//, /^\/kit$/, /^\/api\//, /^\/test2?$/];

function pageRoutes(dir = APP): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return pageRoutes(full);
    if (name !== "page.tsx") return [];
    const route = `/${relative(APP, dir)}`.replace(/\/$/, "");
    return [route === "" ? "/" : route];
  });
}

test("every page route has SEO entries", () => {
  const paths = seoPages().map((p) => p.path);
  for (const route of pageRoutes()) {
    if (UNINDEXED.some((re) => re.test(route))) continue;
    if (route.startsWith("/examples") && !examples.length) continue;
    if (route.includes("[")) {
      const prefix = route.slice(0, route.indexOf("["));
      assert.ok(paths.some((p) => p.startsWith(prefix) && p.length > prefix.length), `no SEO entries under ${prefix}`);
    } else {
      assert.ok(paths.includes(route), `no SEO entry for ${route}; add it to lib/seo.ts`);
    }
  }
});

test("paths are unique and well formed", () => {
  const paths = seoPages().map((p) => p.path);
  assert.equal(new Set(paths).size, paths.length);
  for (const p of paths) assert.match(p, /^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/, p);
});

test("titles and descriptions fit search results", () => {
  for (const p of seoPages()) {
    assert.ok(p.title.length >= 3 && p.title.length <= 60, `${p.path} title is ${p.title.length} chars`);
    assert.ok(p.description.length >= 50 && p.description.length <= 300, `${p.path} description is ${p.description.length} chars`);
  }
});

test("page metadata has canonical, Open Graph and Twitter card", () => {
  const path = `/components/${registry[0].name}`;
  const md = pageMetadata(path);
  assert.equal(md.alternates?.canonical, path);
  const images = md.openGraph?.images as { url: string }[];
  assert.equal(images[0].url, ogImagePath(path));
  assert.equal((md.twitter as { card?: string }).card, "summary_large_image");
});

test("JSON-LD is valid JSON with a graph", () => {
  for (const p of seoPages()) {
    const ld = JSON.parse(JSON.stringify(jsonLdFor(p.path)));
    assert.equal(ld["@context"], "https://schema.org");
    assert.ok(ld["@graph"].length >= 1);
  }
  assert.throws(() => getSeoPage("/nope"));
});
