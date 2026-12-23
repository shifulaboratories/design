"use client";

/**
 * BlueprintBuilding: a floor plan draws itself, tips over and rises into a building, storey by storey, until night falls and the windows light up.
 *
 * Use when: an architecture, construction, property or "we build it for you" page should show the whole job from drawing to moving in.
 *
 * Usage:
 * ```tsx
 * <BlueprintBuilding
 *   floors={8}
 *   chapters={[{ title: "We draw it." }, { title: "We raise it." }, { title: "We finish it." }, { title: "You move in." }]}
 * />
 * ```
 */
import * as React from "react";
import { lerp, phase } from "@/lib/motion";
import { seeded, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { createSolids, spin, view, type Solid, type Vec3, type View } from "@/lib/solids";
import { changes, ease, lean, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type BlueprintBuildingProps = {
  /** Four chapters: the drawing, the frame going up, the finished building and the night. */
  chapters: Chapter[];
  /** Storeys, from 4 to 14. The lowest two are wider than the rest. */
  floors?: number;
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

type Mass = { x: number; z: number; w: number; d: number };
const PODIUM: Mass = { x: 0, z: 0, w: 6.2, d: 4 };
const TOWER: Mass = { x: 1.05, z: -0.3, w: 3.5, d: 2.8 };
const STOREY = 0.64;
const SHEET = { w: 10.4, d: 7.4 };

const BLUE: Vec3 = [0.1, 0.27, 0.66];
const INK: Vec3 = [0.86, 0.93, 1];
const CARD: Vec3 = [0.93, 0.95, 0.99];
const CONCRETE: Vec3 = [0.87, 0.84, 0.79];
const PLAZA: Vec3 = [0.72, 0.7, 0.66];
const GLASS: Vec3 = [0.3, 0.42, 0.52];
const LEAF: Vec3 = [0.3, 0.5, 0.27];
const LAMP: Vec3 = [1, 0.8, 0.46];
const WOOD: Vec3 = [0.6, 0.4, 0.26];
const blend = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => lerp(v, b[i], t)) as Vec3;

const trees = [[-4.4, -2.7, 0.5], [-4.35, 0.2, 0.42], [-4.5, 2.6, 0.55], [-2.2, 2.95, 0.4], [2.6, 2.95, 0.48], [4.35, 2.2, 0.55], [4.4, -0.6, 0.44], [4.3, -2.9, 0.5], [0.5, -3.05, 0.42], [-2, -3, 0.5]];
const roofTrees = [[-2.4, 1.1, 0.3], [-2.5, -0.9, 0.34], [-1.5, 1.35, 0.24]];
const lamps = [[-3.6, 3.1], [-1, 3.1], [1.3, 3.1], [3.7, 3.1]];

/** Every pen stroke of the plan: from, to, and how thick. Strokes are drawn in this order. */
const strokes = (() => {
  const list: [number, number, number, number, number][] = [];
  const line = (x1: number, z1: number, x2: number, z2: number, thick = 0.035) => list.push([x1, z1, x2, z2, thick]);
  const rect = ({ x, z, w, d }: Mass, thick = 0.035) => {
    const [l, r, t, b] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    line(l, t, r, t, thick);
    line(r, t, r, b, thick);
    line(r, b, l, b, thick);
    line(l, b, l, t, thick);
  };
  // Grid lines run past the walls, then the walls, rooms and stairs.
  for (let i = 0; i <= 4; i++) line(-3.1 + i * 1.55, -3.3, -3.1 + i * 1.55, 3.3, 0.012);
  for (let i = 0; i <= 3; i++) line(-4.6, -2 + (i * 4) / 3, 4.6, -2 + (i * 4) / 3, 0.012);
  rect(PODIUM, 0.075);
  rect({ ...PODIUM, w: PODIUM.w - 0.24, d: PODIUM.d - 0.24 }, 0.025);
  rect(TOWER, 0.05);
  line(-0.7, -1.88, -0.7, -0.6);
  line(-0.7, 0.2, -0.7, 1.88);
  line(-2.98, 0.2, -1.5, 0.2);
  line(-0.7, 0.45, 2.98, 0.45);
  line(1.6, 0.45, 1.6, 1.88);
  rect({ x: 1.1, z: -0.75, w: 1.1, d: 0.9 });
  for (let i = 1; i < 7; i++) line(0.55 + i * 0.157, -1.2, 0.55 + i * 0.157, -0.3, 0.02);
  rect({ x: 0, z: 0, w: SHEET.w - 0.5, d: SHEET.d - 0.5 }, 0.02);
  rect({ x: 4.05, z: 3.1, w: 1.8, d: 0.7 }, 0.02);
  line(3.3, 3.02, 4.6, 3.02, 0.03);
  line(3.3, 3.22, 4.2, 3.22, 0.03);
  for (const [x, z, r] of trees)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, b = ((i + 1) / 9) * Math.PI * 2;
      line(x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r, 0.022);
    }
  return list;
})();

/** Fits a camera made for the free part of the stage into the whole canvas. */
function place(camera: View, f: SceneFrame, space: { x: number; y: number; width: number; height: number }) {
  const m = camera.matrix;
  for (let i = 0; i < 4; i++) {
    m[i * 4] = (m[i * 4] * space.width) / f.width + (space.x / f.width - 0.5) * 2 * m[i * 4 + 3];
    m[i * 4 + 1] = (m[i * 4 + 1] * space.height) / f.height - (space.y / f.height - 0.5) * 2 * m[i * 4 + 3];
  }
}

const building =
  (floors: number) =>
  (story: StoryState): SceneSetup =>
  (canvas) => {
    const solids = createSolids(canvas, { steps: 2 });
    if (!solids) return null;
    const changed = changes();
    const random = seeded(11);
    /** When each window's light comes on. Some people are never home. */
    const lights = Array.from({ length: 1200 }, () => (random() < 0.2 ? 9 : 0.77 + random() * 0.17));

    return {
      dispose: solids.dispose,
      draw(f) {
        if (!changed(f, story)) return;
        const p = story.current;
        const space = room(f, story);
        const look = lean(f);
        const tip = ease(p, 0.16, 0.36);
        const night = ease(p, 0.7, 0.84);
        const full = floors * STOREY;
        const rise = (i: number) => ease(p, 0.22 + (i / floors) * 0.2, 0.32 + (i / floors) * 0.2);
        /** How finished something at this height is. The finish climbs the building. */
        const done = (y: number) => ease(p, 0.5 + (y / full) * 0.1, 0.56 + (y / full) * 0.1);
        const site = ease(p, 0.48, 0.6);
        // Daylight fades to a deep blue, the same on everything the lamps don't reach.
        const dim = (c: Vec3): Vec3 => [c[0] * lerp(1, 0.4, night), c[1] * lerp(1, 0.43, night), c[2] * lerp(1, 0.62, night)];

        const list: Solid[] = [];
        const box = (at: Vec3, size: Vec3, color: Vec3, more: Partial<Solid> = {}) => list.push({ at, size, color: more.glow ? color : dim(color), round: 0.012, ...more });

        // The sheet of paper becomes the ground.
        box([0, -0.06, 0], [SHEET.w, 0.1, SHEET.d], blend(BLUE, PLAZA, site), { round: 0.04 });
        const lawn = ease(p, 0.5, 0.62);
        if (lawn > 0) for (const [x, z, w, d] of [[-4.35, 0, 1.3, 6.6], [4.4, -0.5, 1.2, 5.6], [0, -2.95, 6.6, 0.9]]) box([x, -0.005 + lawn * 0.02, z], [w * lawn, 0.04, d * lawn], LEAF, { round: 0.02 });

        // Pen strokes, one after another, gone once the walls cover them.
        const left = 1 - ease(p, 0.46, 0.56);
        strokes.forEach(([x1, z1, x2, z2, thick], i) => {
          const at = (i / strokes.length) * 0.75;
          const grown = story.current === 0 ? (at < 0.12 ? 1 : 0) : ease(p, at * 0.17 - 0.02, at * 0.17 + 0.03);
          const long = Math.hypot(x2 - x1, z2 - z1);
          if (grown < 0.01 || left < 0.01) return;
          const mx = lerp(x1, x2, grown / 2), mz = lerp(z1, z2, grown / 2);
          box([mx, 0, mz], [long * grown + thick, 0.018, thick * left], blend(BLUE, INK, 0.96), { turn: spin([0, 1, 0], -Math.atan2(z2 - z1, x2 - x1)), glow: 0.75 * (1 - night) + 0.001, round: 0.004 });
        });

        let y = 0;
        let pane = 0;
        for (let i = 0; i < floors; i++) {
          const up = rise(i);
          const mass = i < 2 ? PODIUM : TOWER;
          const count = Math.round(mass.w / 0.52), deep = Math.round(mass.d / 0.52);
          const from = pane;
          pane += (count + deep) * 2;
          if (up < 0.004) continue;
          const h = STOREY * up, ready = done(y), wall = blend(CARD, CONCRETE, ready);
          // Floor plate with a lip, and the dark core behind the glass.
          box([mass.x, y + 0.04 * up, mass.z], [mass.w + 0.14, 0.09 * up, mass.d + 0.14], wall);
          box([mass.x, y + h / 2, mass.z], [mass.w - 0.22, h, mass.d - 0.22], blend(CARD, [0.16, 0.18, 0.22], ready));
          for (let s = 0; s < 4; s++) {
            const long = s % 2 ? deep : count, side = s % 2 ? mass.d : mass.w, step = side / long;
            for (let k = 0; k < long; k++) {
              const a = -side / 2 + (k + 0.5) * step, out = (s % 2 ? mass.w : mass.d) / 2 - 0.08, sign = s < 2 ? 1 : -1;
              const put = (along: number, away: number): Vec3 => (s % 2 ? [mass.x + away * sign, y + h * 0.54, mass.z + along] : [mass.x + along, y + h * 0.54, mass.z + away * sign]);
              const slab = (wide: number, high: number, thick: number): Vec3 => (s % 2 ? [thick, high, wide] : [wide, high, thick]);
              const on = ready * ease(p, lights[from + (s > 0 ? count : 0) + (s > 1 ? deep : 0) + (s > 2 ? count : 0) + k], lights[from + (s > 0 ? count : 0) + (s > 1 ? deep : 0) + (s > 2 ? count : 0) + k] + 0.02);
              // The ground floor is a lobby, lit from end to end.
              const lit = i === 0 ? night : on;
              box(put(a, out), slab(step * 0.8, h * 0.78, 0.05), lit > 0 ? blend(dim(GLASS), LAMP, lit) : blend(CARD, GLASS, ready), { glow: lit * 0.95, metal: 0.55 * ready * (1 - lit), round: 0.008 });
              box(put(a - step / 2, out + 0.07), slab(0.05, h * 0.92, 0.1), blend(CARD, i < 2 ? WOOD : CONCRETE, ready));
            }
          }
          y += h;
          if (i === 1 || i === floors - 1) box([mass.x, y + 0.05 * up, mass.z], [mass.w + 0.16, 0.12 * up, mass.d + 0.16], wall);
          if (i === 1) {
            const green = ease(p, 0.54, 0.64);
            if (green > 0) {
              box([-1.95, y + 0.12, 0], [2 * green, 0.06, 3.5 * green], LEAF, { round: 0.02 });
              for (const [x, z, r] of roofTrees) tree(x, y + 0.1, z, r * green);
            }
          }
        }
        // Lift room and mast on top.
        const top = rise(floors - 1) * ease(p, 0.5, 0.6);
        if (top > 0.01) {
          box([TOWER.x + 0.4, y + 0.26 * top, TOWER.z], [1.2, 0.5 * top, 1], blend(CARD, WOOD, done(full)));
          box([TOWER.x - 0.9, y + 0.5 * top, TOWER.z], [0.03, 1 * top, 0.03], CONCRETE);
          if (night > 0) list.push({ at: [TOWER.x - 0.9, y + 1.02 * top, TOWER.z], size: [0.1, 0.1, 0.1], round: 0.05, color: f.colors.accent.rgb, glow: night });
        }
        function tree(x: number, ground: number, z: number, r: number) {
          if (r < 0.01) return;
          box([x, ground + r * 0.6, z], [r * 0.2, r * 1.3, r * 0.2], WOOD);
          for (const [dx, dy, dz, s] of [[0, 1.75, 0, 1], [0.35, 1.35, 0.25, 0.72], [-0.38, 1.4, -0.12, 0.66]]) {
            const size = r * s * 1.7;
            list.push({ at: [x + dx * r, ground + dy * r, z + dz * r], size: [size, size, size], round: size / 2, color: dim(blend(LEAF, [0.5, 0.62, 0.3], s - 0.6)) });
          }
        }
        trees.forEach(([x, z, r], i) => tree(x, 0, z, r * ease(p, 0.5 + i * 0.008, 0.58 + i * 0.008)));
        for (const [x, z] of lamps) {
          if (site < 0.01) break;
          box([x, 0.3 * site, z], [0.03, 0.6 * site, 0.03], [0.2, 0.2, 0.22]);
          list.push({ at: [x, 0.62 * site, z], size: [0.13, 0.13, 0.13], round: 0.065, color: blend(CARD, LAMP, night), glow: night });
        }

        const [w, d, h] = [SHEET.w / 2 + 0.2, SHEET.d / 2 + 0.2, full * tip];
        const camera = view({ ...f, width: space.width, height: space.height }, {
          target: [0, lerp(0, full * 0.36, tip), 0],
          fit: [-1, 1].flatMap((i) => [-1, 1].flatMap((j): Vec3[] => [[i * w, 0, j * d], [TOWER.x + i * 1.75, h + 1.2 * tip, TOWER.z + j * 1.4]])),
          lens: 20,
          yaw: lerp(0, -0.45, tip) - ease(p, 0.36, 1) * 0.6 + look.x * 0.12,
          pitch: lerp(1.5, 0.44, tip) + look.y * 0.06,
        });
        place(camera, f, space);
        const air = blend(f.colors.background.rgb, [0.04, 0.06, 0.14], night);
        solids.draw({ ...f, colors: { ...f.colors, background: { css: "", rgb: air } } }, camera, list, { reach: 8.2, center: [0, full * 0.3, 0], floor: -0.12, shadow: lerp(0.22, 0.45, night) });
      },
    };
  };


export function BlueprintBuilding({ chapters, floors = 8, as, screens = 6, className }: BlueprintBuildingProps) {
  const count = Math.min(14, Math.max(4, Math.round(floors)));
  const scene = React.useMemo(() => building(count), [count]);
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.24, 0.5, 0.76]}
      screens={screens}
      rest={0.7}
      scene={scene}
      tones={["theme", "theme", "theme", "light"]}
      label="A floor plan on blue paper rises into a finished building with trees around it, then its windows light up at night"
      className={className}
    >
      <div
        style={{ opacity: phase(0.7, 0.76), background: "linear-gradient(#0a1024, #1a1c3d 62%, #3a2a4a)" }}
        className="absolute inset-0 motion-reduce:hidden"
      />
    </Story>
  );
}
