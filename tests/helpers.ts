import { getEntry } from "../registry";

/** Options for a test that talks about particular components: skipped when company/settings.ts turns one off. */
export function needs(...names: string[]) {
  const off = names.filter((n) => !getEntry(n));
  return { skip: off.length ? `off in this library: ${off.join(", ")}` : false };
}
