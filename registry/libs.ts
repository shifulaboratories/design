/**
 * Helper files several components share. The registry serves each as its own item, and any
 * component that imports one lists it as a dependency, so the install command brings it along.
 * To add one: write lib/<name>.ts and add it here.
 */
export type SharedLib = {
  name: string;
  path: string;
  title: string;
  description: string;
  /** Other shared helpers this one imports, by name. */
  needs?: string[];
};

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
    name: "menu",
    path: "lib/menu.ts",
    title: "Full-screen menu helper",
    description: "A hook for opening and closing a full-screen menu, with Escape, focus and scroll locking. The full-screen menus import it.",
  },
  {
    name: "rope",
    path: "lib/rope.ts",
    title: "Rope helper",
    description: "Strings, straps, cables and chains that swing, sag and can be pulled about, in 2D or 3D. The hanging and cable components import it.",
  },
  {
    name: "bodies",
    path: "lib/bodies.ts",
    title: "Solid bodies",
    description: "Boxes and balls that fall, stack, topple and collide in 3D, fall asleep at rest and can play time backwards. Made to be drawn with the solid shapes helper.",
    needs: ["scene", "solids"],
  },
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
    name: "land",
    path: "lib/land.ts",
    title: "World land",
    description: "Tells you whether a latitude and longitude is on land. The globe and the hex map import it.",
  },
  {
    name: "story",
    path: "lib/story.tsx",
    title: "Scroll story frame",
    description: "A pinned stage where scrolling plays one picture from start to finish, with chapters of text beside it. The scroll stories import it.",
    needs: ["motion", "scene"],
  },
  {
    name: "textures",
    path: "lib/textures.ts",
    title: "Image textures",
    description: "Loads pictures into WebGL textures, one by one or as a stack of equal cards. The image effects and galleries import it.",
  },
  {
    name: "shapes",
    path: "lib/shapes.ts",
    title: "Logo and letter shapes",
    description: "Measures a logo or word so a shader can light it: how far each point is from the edge. The material effects import it.",
  },
  {
    name: "backdrop",
    path: "lib/backdrop.tsx",
    title: "Backdrop helpers",
    description: "A section with a live canvas behind its content, theme colours for the canvas, and a pause button.",
    needs: ["motion"],
  },
  {
    name: "shader",
    path: "lib/shader.tsx",
    title: "Shader backgrounds",
    description: "Full-bleed WebGL backgrounds on the scene frame: cursor, clicks, theme colours, noise, and text that stays readable on top.",
    needs: ["scene"],
  },
  {
    name: "solids",
    path: "lib/solids.ts",
    title: "Solid shapes",
    description: "Draws hundreds of rounded 3D boxes and balls with real light, reflections and shadows in WebGL 2. The product and data scenes import it.",
    needs: ["scene"],
  },
  {
    name: "lettering",
    path: "lib/lettering.tsx",
    title: "Lettering helpers",
    description: "Fits a headline to its box in the theme's display font and turns letters into masks, distances and textures. The canvas text effects import it.",
    needs: ["scene"],
  },
  {
    name: "machine",
    path: "lib/machine.tsx",
    title: "Machine kit",
    description: "Builds lifelike objects people can operate: moulded shapes, metal, glass and tube screens in WebGL 2, with real buttons over the parts. The retro machines import it.",
    needs: ["motion"],
  },
];

/** The shared helpers a list of imports calls for, with the helpers those need in turn. */
export function libsFor(imports: string[]) {
  const direct = sharedLibs.filter((lib) => imports.includes(`@/lib/${lib.name}`));
  return sharedLibs.filter((lib) => direct.includes(lib) || direct.some((d) => d.needs?.includes(lib.name)));
}

/** The shared helpers a component's source uses, besides lib/utils.ts, which they all use. */
export const libsUsed = (source: string) => libsFor([...source.matchAll(/from ["'](@\/lib\/[\w-]+)["']/g)].map((m) => m[1]));
