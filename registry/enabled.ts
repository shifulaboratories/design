/** Works out which components a library offers from the lists in company/settings.ts. */
type Entry = { name: string; registryDependencies?: string[] };

const list = (names: string[]) => names.map((n) => `"${n}"`).join(", ");

/**
 * Library components the settings leave on, then the company's own. Throws with what to change when a
 * list names something that doesn't exist, or turns off a component that another one needs.
 */
export function enabled<T extends Entry>(library: T[], company: T[], choice: { only?: string[]; off?: string[] } = {}): T[] {
  const libraryNames = new Set(library.map((e) => e.name));
  const known = new Set([...libraryNames, ...company.map((e) => e.name)]);
  const repeated = company.filter((e) => libraryNames.has(e.name)).map((e) => e.name);
  if (repeated.length) throw new Error(`company/registry.ts reuses library names: ${list(repeated)}. Pick new names.`);
  const unknown = [...(choice.only ?? []), ...(choice.off ?? [])].filter((n) => !known.has(n));
  if (unknown.length) throw new Error(`company/settings.ts names components that don't exist: ${list(unknown)}.`);

  const only = choice.only && new Set(choice.only);
  const off = new Set(choice.off);
  const on = [...library.filter((e) => !only || only.has(e.name)), ...company].filter((e) => !off.has(e.name));

  const names = new Set(on.map((e) => e.name));
  const neededBy = new Map<string, string[]>();
  for (const e of on)
    for (const dep of e.registryDependencies ?? []) if (!names.has(dep)) neededBy.set(dep, [...(neededBy.get(dep) ?? []), e.name]);
  if (neededBy.size)
    throw new Error(
      `company/settings.ts turns off components that others need:\n${[...neededBy].map(([dep, by]) => `  "${dep}" is used by ${list(by)}`).join("\n")}\nTurn those off too, or leave the ones they need on.`,
    );
  return on;
}
