import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { filesToKeep, keepOldFiles } from "../scripts/keep-old-files";

const now = new Date("2026-12-24T00:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

test("keeps replaced files for a week, counted from the update that replaced them", () => {
  const live = { "chunks/same.js": null, "chunks/replaced.js": null, "chunks/recent.js": daysAgo(3), "chunks/old.js": daysAgo(8) };
  assert.deepEqual(filesToKeep(live, ["chunks/same.js"], now), {
    "chunks/replaced.js": now.toISOString(),
    "chunks/recent.js": daysAgo(3),
  });
});

test("drops the oldest files first at the limit, and paths that leave the folder", () => {
  const live = { "a.js": daysAgo(5), "b.js": daysAgo(1), "../../evil.js": null, "/etc/x": null };
  assert.deepEqual(filesToKeep(live, [], now, 1), { "b.js": daysAgo(1) });
});

function build(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "keep-"));
  mkdirSync(join(root, "static/chunks"), { recursive: true });
  mkdirSync(join(root, "public"));
  for (const [file, body] of Object.entries(files)) writeFileSync(join(root, "static", file), body);
  return { root, staticDir: join(root, "static"), publicDir: join(root, "public") };
}

test("copies the live site's old files into the new build", async () => {
  const list = JSON.stringify({ "chunks/old.js": null, "chunks/gone.js": null, "chunks/new.js": null });
  const server = createServer((req, res) => {
    if (req.url === "/deploy-files.json") return res.end(list);
    if (req.url === "/_next/static/chunks/old.js") return res.setHeader("content-type", "text/javascript").end("old");
    res.writeHead(404, { "content-type": "text/html" }).end("<h1>404</h1>");
  }).listen(0);
  try {
    const { root, ...dirs } = build({ "chunks/new.js": "new" });
    await keepOldFiles({ site: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, now, ...dirs });
    assert.equal(readFileSync(join(root, "static/chunks/old.js"), "utf8"), "old");
    assert.equal(readFileSync(join(root, "static/chunks/new.js"), "utf8"), "new");
    assert.deepEqual(JSON.parse(readFileSync(join(root, "public/deploy-files.json"), "utf8")), {
      "chunks/new.js": null,
      "chunks/old.js": now.toISOString(),
    });
  } finally {
    server.close();
  }
});

test("a live site that can't be reached doesn't stop the build", async () => {
  const { root, ...dirs } = build({ "chunks/new.js": "new" });
  await keepOldFiles({ site: "http://127.0.0.1:1", now, ...dirs });
  assert.deepEqual(JSON.parse(readFileSync(join(root, "public/deploy-files.json"), "utf8")), { "chunks/new.js": null });
});
