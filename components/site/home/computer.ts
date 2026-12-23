/**
 * The computer the chip goes into, around the chip and in the chip's own units: a case with a board, a deck
 * of keys that closes over it, and a lid whose screen is a real element, laid over the drawing.
 */
import { clamp, lerp } from "@/lib/motion";
import { mix, seeded, type SceneFrame } from "@/lib/scene";
import { spin, view, type Solid, type Vec3, type View } from "@/lib/solids";
import { between } from "./keyboard-case";

/** How far along each move is, 0 to 1. */
export type Moves = {
  /** The case comes up under the chip while the camera backs away. */
  dock: number;
  /** The keys come down over the chip. */
  deck: number;
  /** The lid swings up. */
  lid: number;
  /** The camera comes round to face the screen. */
  face: number;
};

const WIDE = 20;
const DEEP = 13;
const BEZEL = 0.4;
/** Top of the deck, and the line the lid turns on. */
const TOP = 0.92;
const HINGE: Vec3 = [0, TOP + 0.12, -DEEP / 2 + 0.12];
const UPRIGHT = (100 * Math.PI) / 180;
const FLOOR = -0.72;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** The screen once the camera faces it: its box in the frame, in pixels, and its size in the scene. */
function screenBox(f: SceneFrame) {
  const top = 56 + f.height * 0.045, bottom = f.height * 0.1;
  const width = Math.min(f.width - 24, f.width * 0.94), height = f.height - top - bottom;
  const shape = clamp(width / height, 0.8, 1.75);
  const w = Math.min(width, height * shape);
  const across = WIDE - BEZEL * 2;
  return { w: Math.round(w), h: Math.round(w / shape), middle: top + height / 2, across, up: across / shape };
}

export function computerView(f: SceneFrame, own: View, { dock, lid, face }: Moves): View {
  const box = screenBox(f), t = smooth(face);
  const up: Vec3 = [0, Math.sin(UPRIGHT), Math.cos(UPRIGHT)];
  const perPixel = box.across / box.w;
  // Aimed so that the screen's middle lands where its box is.
  const along = BEZEL + box.up / 2 + (box.middle - f.height / 2) * perPixel;
  const sway = (f.pointer.x / f.width - 0.5) * 0.2 * f.pointer.over * (1 - t);
  const camera = view(f, {
    target: [0, lerp(lerp(3.6, 5.6, smooth(lid)), HINGE[1] + up[1] * along, t), lerp(-1.5, HINGE[2] + up[2] * along, t)],
    height: lerp(Math.max(box.up + 13.5, 27 / (f.width / f.height)), perPixel * f.height, t),
    lens: 26,
    yaw: lerp(-0.5, 0, t) + sway,
    pitch: lerp(0.62, UPRIGHT - Math.PI / 2, t),
  });
  return dock < 1 ? between(own, camera, smooth(dock), f) : camera;
}

/** Size and CSS transform that lay an element over the screen. */
export function screenPlace(f: SceneFrame, camera: View, { lid }: Moves) {
  const box = screenBox(f), k = box.across / box.w;
  const angle = lerp(Math.PI, UPRIGHT, smooth(lid));
  const s = Math.sin(angle), c = Math.cos(angle), m = camera.matrix;
  /** A direction (or, with `w` 1, a point) as pixels times distance. */
  const put = ([x, y, z]: Vec3, w = 0) => {
    const [cx, cy, , cw] = [0, 1, 2, 3].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12] * w);
    return [((cx + cw) * f.width) / 2, ((cw - cy) * f.height) / 2, cw];
  };
  const high = BEZEL + box.up, out = 0.05;
  const right = put([k, 0, 0]), down = put([0, -s * k, -c * k]);
  const corner = put([-box.across / 2, HINGE[1] + s * high - c * out, HINGE[2] + c * high + s * out], 1);
  const n = (v: number) => (v / corner[2]).toFixed(7);
  return {
    width: box.w,
    height: box.h,
    transform: `matrix3d(${n(right[0])},${n(right[1])},0,${n(right[2])},${n(down[0])},${n(down[1])},0,${n(down[2])},0,0,1,0,${n(corner[0])},${n(corner[1])},0,1)`,
  };
}

const random = seeded(31);
const parts = Array.from({ length: 70 }, () => ({ x: (random() - 0.5) * 18, z: (random() - 0.5) * 11.4, w: 0.15 + random() * 0.5, d: 0.12 + random() * 0.35, h: 0.08 + random() * 0.18, pale: random() }))
  // Clear of the chip and the big parts.
  .filter(({ x, z }) => Math.max(Math.abs(x), Math.abs(z)) > 2.6 && !(Math.abs(x) > 4.6 && z < -1) && z < 2.4);
const traces = Array.from({ length: 18 }, (_, i) => ({ side: i % 2 ? 1 : -1, z: (Math.floor(i / 2) - 4) * 0.3, long: 2 + random() * 5, off: random() }));

const keys: { x: number; z: number; w: number; bright?: boolean }[] = [];
for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) keys.push({ x: (i - 6.5) * 1.3, z: -4.9 + row * 1.2, w: 1.12, bright: (row === 0 && i === 0) || (row === 2 && i === 13) });
for (let i = 0; i < 8; i++) keys.push({ x: (i < 4 ? i - 6.5 : i - 0.5) * 1.3, z: -0.1, w: 1.12 });
keys.push({ x: 0, z: -0.1, w: 1.3 * 6 - 0.18 });

export function computerSolids(f: SceneFrame, { dock, deck, lid }: Moves): { solids: Solid[]; floor: number; reach: number } {
  const { background, accent } = f.colors;
  const box = screenBox(f);
  const black = { css: "", rgb: [0.07, 0.075, 0.09] as Vec3 };
  const silver = { css: "", rgb: [0.72, 0.74, 0.78] as Vec3 };
  const gold = { css: "", rgb: [0.93, 0.7, 0.32] as Vec3 };
  const seen = clamp(dock * 1.6), sink = (1 - smooth(dock)) * -7;
  const solids: Solid[] = [];
  const add = (at: Vec3, size: Vec3, color: { rgb: Vec3 }, more: Partial<Solid> = {}) =>
    solids.push({
      round: 0.04, ...more,
      at: [at[0], at[1] + sink, at[2]], size,
      color: color.rgb.map((v, i) => lerp(background.rgb[i], v, seen)) as Vec3,
      glow: lerp(1, more.glow ?? 0, seen),
    });

  // The case.
  add([0, -0.58, 0], [WIDE, 0.24, DEEP], silver, { metal: 0.7, round: 0.12 });
  for (const s of [-1, 1]) {
    add([0, 0.05, s * (DEEP / 2 - 0.12)], [WIDE, 1.3, 0.24], silver, { metal: 0.7, round: 0.1 });
    add([s * (WIDE / 2 - 0.12), 0.05, 0], [0.24, 1.3, DEEP], silver, { metal: 0.7, round: 0.1 });
  }
  if (deck < 1) {
    add([0, -0.4, -1.8], [19.2, 0.12, 9], mix(black, accent, 0.1), { metal: 0.15 });
    // Batteries at the front, and a finned cooler on each side at the back.
    for (const x of [-6.3, 0, 6.3]) add([x, -0.12, 4.4], [6, 0.6, 3.2], mix(black, silver, 0.4), { metal: 0.5, round: 0.12 });
    add([-6.3, 0.2, 4.4], [3, 0.03, 0.14], accent, { glow: 0.8 });
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) add([s * (5.2 + i * 0.44), 0, -3.7], [0.16, 0.76, 4], silver, { metal: 1 });
    for (const t of traces) {
      add([t.side * (2 + t.long / 2), -0.33, t.z], [t.long, 0.02, 0.06], gold, { metal: 0.8, round: 0.008 });
      const run = f.still ? t.off : (f.time * 0.5 + t.off) % 1;
      add([t.side * (2 + t.long * (1 - run)), -0.31, t.z], [0.4, 0.03, 0.08], accent, { glow: 1, round: 0.012 });
    }
    for (const p of parts) add([p.x, -0.34 + p.h / 2, p.z], [p.w, p.h, p.d], mix(black, silver, p.pale * 0.6), { metal: 0.4, round: 0.02 });
  }

  // The deck slides in from the front, and its keys drop into it from the middle outwards.
  if (deck > 0) {
    const away = 1 - smooth(clamp(deck / 0.6)), up = away * 2.4, out = away * 24;
    add([0, TOP - 0.12 + up, out], [WIDE, 0.24, DEEP], silver, { metal: 0.7, round: 0.1 });
    add([0, TOP + 0.005 + up, out - 2.5], [18.5, 0.03, 6.2], mix(black, silver, 0.1));
    add([0, TOP + 0.005 + up, out + 3.7], [6.6, 0.02, 4.2], mix(silver, black, 0.14), { metal: 0.6 });
    for (const k of keys) {
      const late = clamp((deck - 0.4 - Math.hypot(k.x, k.z) * 0.02) / 0.4);
      add([k.x, TOP + 0.1 + (1 - late) ** 2 * 18, k.z], [k.w, 0.18, 1.02], k.bright ? accent : mix(black, silver, 0.1), { round: 0.07 });
    }
  }

  // The lid lies flat behind the case, then comes up.
  const angle = lerp(Math.PI, UPRIGHT, smooth(lid));
  const s = Math.sin(angle), c = Math.cos(angle), long = box.up + BEZEL * 2;
  const turn = spin([1, 0, 0], Math.PI / 2 - angle);
  const on = (up: number, out: number): Vec3 => [0, HINGE[1] + s * up - c * out, HINGE[2] + c * up + s * out];
  add(on(long / 2, -0.16), [WIDE, long, 0.24], silver, { metal: 0.7, round: 0.1, turn });
  add(on(long / 2, -0.02), [WIDE - 0.36, long - 0.36, 0.06], black, { round: 0.03, glow: 0.8, turn });
  add([0, HINGE[1] - 0.06, HINGE[2] - 0.06], [14, 0.26, 0.26], mix(black, silver, 0.3), { metal: 0.6, round: 0.13 });
  return { solids, floor: FLOOR + sink, reach: 17 };
}
