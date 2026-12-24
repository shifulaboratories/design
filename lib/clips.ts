import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { defaultTheme } from "./themes";

/** Components that have a moving preview (npm run clips). Read from disk, so only prerendered pages may call it. */
export function clipNames(): Set<string> {
  const dir = join(process.cwd(), "public/clips", defaultTheme.slug);
  return new Set(existsSync(dir) ? readdirSync(dir).map((f) => f.replace(".webm", "")) : []);
}
