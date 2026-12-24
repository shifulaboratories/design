/**
 * Keeps the scripts, styles and fonts of recent versions online after an update.
 *
 * A deploy replaces every file, so a tab opened before it, or a visitor whose nearest Cloudflare
 * location is still on the other version, asks for files that no longer exist. This runs after
 * `next build` in every Cloudflare build (open-next.config.ts), copies the live site's files that the
 * new build no longer has into .next/static, and lists them all in /deploy-files.json for next time.
 *
 * It never fails a build: if the live site can't be read, the update goes out without the old files.
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { SITE_URL } from "../lib/seo";

/** Path under /_next/static/ → when a newer version stopped using it, or null while it's in use. */
export type DeployFiles = Record<string, string | null>;

const LIST = "deploy-files.json";
const KEEP_DAYS = 7;
/** Cloudflare's free plan allows 20,000 files in all. */
const KEEP_AT_MOST = 8_000;

const isSafe = (file: string) => /^[\w~-][\w.~-]*(\/[\w~-][\w.~-]*)*$/.test(file);

/** Picks the old files to keep, most recently replaced first. */
export function filesToKeep(live: DeployFiles, current: string[], now: Date, atMost = KEEP_AT_MOST): DeployFiles {
  const inUse = new Set(current);
  const oldest = now.getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  return Object.fromEntries(
    Object.entries(live)
      .filter(([file]) => isSafe(file) && !inUse.has(file))
      .map(([file, replaced]): [string, string] => [file, replaced ?? now.toISOString()])
      .filter(([, replaced]) => Date.parse(replaced) >= oldest)
      .sort((a, b) => Date.parse(b[1]) - Date.parse(a[1]))
      .slice(0, atMost),
  );
}

const get = (url: string) => fetch(url, { signal: AbortSignal.timeout(15_000) });

export async function keepOldFiles({ site = SITE_URL, staticDir = ".next/static", publicDir = "public", now = new Date() } = {}) {
  const current = readdirSync(staticDir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(join(staticDir, "/").length));

  let live: DeployFiles = {};
  try {
    const res = await get(`${site}/${LIST}`);
    if (res.ok) live = (await res.json()) as DeployFiles;
    else console.warn(`keep-old-files: ${site}/${LIST} answered ${res.status}, so no old files are kept this time.`);
  } catch (error) {
    console.warn(`keep-old-files: couldn't read ${site}/${LIST}, so no old files are kept this time.`, error);
  }

  const kept: DeployFiles = {};
  const queue = Object.entries(filesToKeep(live, current, now));
  const wanted = queue.length;
  const download = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [file, replaced] = next;
      try {
        const res = await get(`${site}/_next/static/${file}`);
        // A missing file comes back as the site's 404 page.
        if (!res.ok || res.headers.get("content-type")?.includes("text/html")) continue;
        const target = join(staticDir, file);
        const body = Buffer.from(await res.arrayBuffer());
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, body);
        kept[file] = replaced;
      } catch {
        // Left out of the list, so the next build doesn't look for it either.
      }
    }
  };
  await Promise.all(Array.from({ length: 24 }, download));

  const list: DeployFiles = { ...Object.fromEntries(current.map((file) => [file, null])), ...kept };
  writeFileSync(join(publicDir, LIST), JSON.stringify(list));
  console.log(`keep-old-files: ${current.length} current files, kept ${Object.keys(kept).length} of ${wanted} old ones.`);
  return list;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (existsSync(".next/static")) keepOldFiles().catch((error) => console.warn("keep-old-files: skipped.", error));
}
