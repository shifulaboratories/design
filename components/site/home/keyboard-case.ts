/**
 * The inside of the keyboard on the home page: a case with a board, and a plate of switches over it. The
 * chip sits on the board, drawn at `CHIP` times its own size. The keys themselves are Keyboard3d's.
 */
import { keyboardKeys } from "@/components/ui/keyboard-3d";
import { clamp, lerp } from "@/lib/motion";
import { mix, seeded, type SceneFrame } from "@/lib/scene";
import { isDark, view, type Solid, type Vec3, type View } from "@/lib/solids";

/** Keyboard3d's own camera, from components/ui/keyboard-3d.tsx. */
export const YAW = -0.2;
export const PITCH = 0.92;
const ZOOM = 3.4;
const LIFT = 0.06;

export type Spot = { x: number; y: number; width: number; height: number };

/** Where an element is inside another, by its middle. */
export function spotIn(root: HTMLElement, el: HTMLElement | null): Spot {
  const a = root.getBoundingClientRect(), b = el?.getBoundingClientRect() ?? a;
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, width: Math.max(1, b.width), height: Math.max(1, b.height) };
}

/** How Keyboard3d would draw itself in that spot: its distance, its middle, and pixels per unit at a distance of 1. */
export const keyboardLens = (spot: Spot) => ({
  far: Math.max(15, (24.5 * spot.height) / spot.width),
  scale: (spot.height * ZOOM) / 2,
  x: spot.x,
  y: spot.y - (LIFT * spot.height) / 2,
});

/** The same picture from a camera that covers the whole frame. */
export function keyboardView(f: SceneFrame, spot: Spot, yaw: number, pitch: number): View {
  const { far, scale, x, y } = keyboardLens(spot);
  const focal = (2 * scale) / f.height;
  const camera = view(f, { height: (2 * far) / focal, lens: (Math.atan(1 / focal) * 360) / Math.PI, yaw, pitch });
  for (let i = 0; i < 16; i += 4) {
    camera.matrix[i] += camera.matrix[i + 3] * ((x / f.width) * 2 - 1);
    camera.matrix[i + 1] += camera.matrix[i + 3] * (1 - (y / f.height) * 2);
  }
  return camera;
}

/** The chip's size inside the keyboard, and the height of its middle. */
const CHIP = 0.64;
const FLOOR = -0.62;
const SEAT = FLOOR + 0.06 + 0.305 * CHIP;

/** Rewrites a camera for the keyboard's units as one for the chip's units, or back. */
export function rescale(matrix: Float32Array, to: "chip" | "keyboard") {
  const size = to === "chip" ? CHIP : 1 / CHIP;
  const rise = to === "chip" ? SEAT : -SEAT / CHIP;
  return matrix.map((v, i) => (i < 12 ? v * size : v + matrix[i - 8] * rise));
}

/** Part of the way from one camera to another. */
export function between(a: View, b: View, t: number, f: SceneFrame): View {
  const matrix = a.matrix.map((v, i) => lerp(v / a.matrix[15], b.matrix[i] / b.matrix[15], t));
  return {
    ...b,
    matrix,
    eye: a.eye.map((v, i) => lerp(v, b.eye[i], t)) as Vec3,
    project([x, y, z]) {
      const [px, py, , w] = [0, 1, 2, 3].map((r) => matrix[r] * x + matrix[r + 4] * y + matrix[r + 8] * z + matrix[r + 12]);
      return [(0.5 + px / w / 2) * f.width, (0.5 - py / w / 2) * f.height, w];
    },
  };
}

export const toChip = (v: Vec3): Vec3 => [v[0] / CHIP, (v[1] - SEAT) / CHIP, v[2] / CHIP];

const random = seeded(12);
const parts = Array.from({ length: 34 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  return { x: side * (1.75 + random() * (side < 0 ? 0.7 : 4)), z: (random() - 0.5) * 3.7, w: 0.08 + random() * 0.26, d: 0.08 + random() * 0.16, h: 0.05 + random() * 0.1, pale: random() };
});
const traces = Array.from({ length: 14 }, (_, i) => ({ z: (i % 7) * 0.24 - 0.72, side: i < 7 ? -1 : 1, long: 1.6 + random() * 2.8, off: random() }));

/** `open` lifts the plate off the board, and `drop` sends the case away once the camera is on the chip. */
export function caseSolids(f: SceneFrame, open: number, drop: number): Solid[] {
  if (drop >= 1) return [];
  const { background, foreground, surface, accent } = f.colors;
  const dark = isDark(f);
  const shell = dark ? mix(background, foreground, 0.1) : mix(foreground, surface, 0.12);
  const black = { css: "", rgb: [0.07, 0.075, 0.09] as Vec3 };
  const silver = { css: "", rgb: [0.72, 0.74, 0.78] as Vec3 };
  const gold = { css: "", rgb: [0.93, 0.7, 0.32] as Vec3 };
  const list: Solid[] = [];
  const add = (at: Vec3, size: Vec3, color: { rgb: Vec3 }, more: Partial<Solid> = {}) =>
    list.push({
      round: 0.03, ...more,
      at: toChip([at[0], at[1] - drop * drop * 9, at[2]]),
      size: size.map((v) => v / CHIP) as Vec3,
      color: color.rgb.map((v, i) => lerp(v, background.rgb[i], clamp(drop * 1.3))) as Vec3,
      glow: lerp(more.glow ?? 0, 1, clamp(drop * 1.3)),
    });

  add([0, (FLOOR - 0.98) / 2, 0], [12.7, FLOOR + 0.98, 4.72], shell, { round: 0.12 });
  for (const s of [-1, 1]) {
    add([0, -0.49, s * 2.27], [12.7, 0.98, 0.18], shell, { round: 0.08 });
    add([s * 6.26, -0.49, 0], [0.18, 0.98, 4.72], shell, { round: 0.08 });
  }
  add([0, FLOOR + 0.02, 0], [12.3, 0.06, 4.32], mix(black, accent, 0.1), { metal: 0.15 });
  // A battery on the left, a radio on the right, and gold running from both to the chip.
  add([-4.55, FLOOR + 0.17, 0], [2.7, 0.26, 3], mix(black, silver, 0.5), { metal: 0.7, round: 0.12 });
  add([-4.55, FLOOR + 0.31, 0], [1.5, 0.02, 0.1], accent, { glow: 0.8 });
  add([4.6, FLOOR + 0.12, -1], [1.3, 0.16, 1.1], silver, { metal: 1 });
  for (const t of traces) {
    const middle = t.side * (1.2 + t.long / 2);
    add([middle, FLOOR + 0.055, t.z], [t.long, 0.015, 0.035], gold, { metal: 0.8, round: 0.005 });
    const run = f.still ? t.off : (f.time * 0.5 + t.off) % 1;
    add([t.side * (1.2 + t.long * (1 - run)), FLOOR + 0.07, t.z], [0.22, 0.03, 0.05], accent, { glow: 1, round: 0.012 });
  }
  for (const p of parts) add([p.x, FLOOR + 0.05 + p.h / 2, p.z], [p.w, p.h, p.d], mix(black, silver, p.pale * 0.6), { metal: 0.4, round: 0.015 });

  const lift = clamp((open - 0.36) / 0.4) ** 2 * 8;
  if (lift < 8) {
    add([0, 0.05 + lift, 0], [12.4, 0.07, 4.44], mix(black, silver, 0.22), { metal: 0.6 });
    for (const k of keyboardKeys) {
      add([k.x, 0.15 + lift, k.z], [0.56, 0.2, 0.56], mix(black, silver, 0.08), { round: 0.05 });
      add([k.x, 0.29 + lift, k.z], [0.2, 0.14, 0.2], accent, { round: 0.03 });
    }
  }
  return list;
}
