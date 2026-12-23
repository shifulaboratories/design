/**
 * Helper files several components share. The registry serves each as its own item, and any
 * component that imports one lists it as a dependency, so the install command brings it along.
 * To add one: write lib/<name>.ts and add it here.
 */
export type SharedLib = { name: string; path: string; title: string; description: string };

export const sharedLibs: SharedLib[] = [
  {
    name: "motion",
    path: "lib/motion.ts",
    title: "Motion helpers",
    description: "Hooks for reduced motion, in-view checks, frame loops, pointer, scroll and drag. The animated components import it.",
  },
  {
    name: "scene",
    path: "lib/scene.tsx",
    title: "Scene frame",
    description: "The canvas frame behind the 3D scenes: draws only on screen, a still version, drag and arrow keys, a pause button and theme colours.",
  },
  {
    name: "solids",
    path: "lib/solids.ts",
    title: "Solid shapes",
    description: "Draws hundreds of rounded 3D boxes and balls with real light, reflections and shadows in WebGL 2. The product and data scenes import it.",
  },
];

/** The shared helpers a component's source imports, besides lib/utils.ts, which they all use. */
export const libsUsed = (source: string) => sharedLibs.filter((lib) => new RegExp(`from ["']@/lib/${lib.name}["']`).test(source));
