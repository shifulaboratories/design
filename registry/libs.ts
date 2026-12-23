/**
 * Helper files several components share. The registry serves each as its own item, and any
 * component that imports one lists it as a dependency, so the install command brings it along.
 * To add one: write lib/<name>.ts and add it here.
 */
export type SharedLib = { name: string; path: string; title: string; description: string };

export const sharedLibs: SharedLib[] = [
  {
    name: "glass",
    path: "lib/glass.ts",
    title: "Liquid glass helper",
    description: "A hook that bends whatever is behind an element, like the edge of thick glass. The glass components import it.",
  },
  {
    name: "spring",
    path: "lib/spring.ts",
    title: "Spring helper",
    description: "A hook that moves values with overshoot and wobble, and stops at rest. The playful controls import it.",
  },
  {
    name: "motion",
    path: "lib/motion.ts",
    title: "Motion helpers",
    description: "Hooks for reduced motion, in-view checks, frame loops, pointer, scroll and drag. The animated components import it.",
  },
];

/** The shared helpers a component's source imports, besides lib/utils.ts, which they all use. */
export const libsUsed = (source: string) => sharedLibs.filter((lib) => new RegExp(`from ["']@/lib/${lib.name}["']`).test(source));
