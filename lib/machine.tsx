"use client";

/**
 * Machine: real-looking objects people can operate. Moulded plastic, brushed metal, glass and tube
 * screens in plain WebGL 2, with real `<button>`s laid over the parts, so every machine works with a
 * mouse, a finger, a keyboard and a screen reader. No 3D library.
 *
 *  - shapes: `extrude`, `lathe`, `tube`, `sheet` and `card`, all with softly rounded edges
 *  - `<Machine setup={…}>` builds the object once and draws only while something moves
 *  - `<Spot name="play">` is a button that follows a part of the machine around the picture
 *  - where WebGL is missing the spots turn into an ordinary row of buttons
 */
import * as React from "react";
import { clamp, createLoop, damp, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Rgb = V3;

/* ---------- Shapes ---------- */

export type Mesh = { data: Float32Array; index: Uint32Array };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Turns points and triangles into a mesh. Edges sharper than `crease` degrees stay sharp and the rest
 * are smoothed. Without `uv`, pictures are laid flat across each side of the shape's own box.
 */
export function mesh(points: V3[], tris: number[], { crease = 38, uv, open = false }: { crease?: number; uv?: V2[]; open?: boolean } = {}): Mesh {
  const faces = tris.length / 3;
  const normals: V3[] = [];
  const around: number[][] = points.map(() => []);
  let volume = 0;
  for (let f = 0; f < faces; f++) {
    const [a, b, c] = [points[tris[f * 3]], points[tris[f * 3 + 1]], points[tris[f * 3 + 2]]];
    const n = cross(sub(b, a), sub(c, a));
    volume += dot(a, n);
    normals.push(n);
    for (let k = 0; k < 3; k++) around[tris[f * 3 + k]].push(f);
  }
  const flip = !open && volume < 0 ? -1 : 1;
  const low: V3 = [Infinity, Infinity, Infinity], high: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of points)
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], p[k]);
      high[k] = Math.max(high[k], p[k]);
    }
  const across = (p: V3, k: number) => (p[k] - low[k]) / (high[k] - low[k] || 1);
  const sharp = Math.cos((crease * Math.PI) / 180);
  const units = normals.map(unit);
  const data: number[] = [], index: number[] = [];
  const made: number[][] = points.map(() => []);
  for (let f = 0; f < faces; f++) {
    const u = units[f];
    if (!Math.hypot(...normals[f])) continue;
    for (let k = 0; k < 3; k++) {
      const v = tris[f * 3 + k], p = points[v];
      let n: V3 = [0, 0, 0];
      for (const g of around[v]) if (dot(units[g], u) > sharp) n = [n[0] + normals[g][0], n[1] + normals[g][1], n[2] + normals[g][2]];
      n = unit(n).map((x) => x * flip) as V3;
      const [ax, ay, az] = u.map(Math.abs);
      const at: V2 = uv ? uv[v] : az >= ax && az >= ay ? [across(p, 0), across(p, 1)] : ay >= ax ? [across(p, 0), 1 - across(p, 2)] : [across(p, 2), across(p, 1)];
      let id = made[v].find((i) => Math.abs(data[i * 8 + 3] - n[0]) + Math.abs(data[i * 8 + 4] - n[1]) + Math.abs(data[i * 8 + 5] - n[2]) + Math.abs(data[i * 8 + 6] - at[0]) + Math.abs(data[i * 8 + 7] - at[1]) < 1e-3);
      if (id === undefined) {
        id = data.length / 8;
        data.push(...p, ...n, ...at);
        made[v].push(id);
      }
      index.push(id);
    }
  }
  return { data: new Float32Array(data), index: new Uint32Array(index) };
}

/** Rounds the corners of an outline or a profile. A point can carry its own radius: [x, y, radius]. */
export function rounded(points: (V2 | V3)[], radius: number, { open = false, steps = 6 }: { open?: boolean; steps?: number } = {}): V2[] {
  const out: V2[] = [];
  points.forEach((p, i) => {
    const r = p[2] ?? radius;
    const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
    if (!r || (open && (i === 0 || i === points.length - 1))) return out.push([p[0], p[1]]);
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ua = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)) / 2;
    const d = Math.min(r / Math.tan(half), la * 0.499, lb * 0.499), w = Math.sin(half);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, k0 = (1 - t) ** 2, k1 = 2 * w * t * (1 - t), k2 = t * t, k = k0 + k1 + k2;
      out.push([0, 1].map((j) => ((p[j] + ua[j] * d) * k0 + p[j] * k1 + (p[j] + ub[j] * d) * k2) / k) as V2);
    }
  });
  return out;
}

export const rect = (w: number, h: number, corner = 0, x = 0, y = 0): V2[] =>
  rounded([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], corner);

export const circle = (radius: number, x = 0, y = 0, sides = 40): V2[] =>
  Array.from({ length: sides }, (_, i) => [x + Math.cos((i / sides) * Math.PI * 2) * radius, y + Math.sin((i / sides) * Math.PI * 2) * radius]);

const turn2 = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const area = (o: V2[]) => o.reduce((s, p, i) => s + p[0] * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * p[1], 0) / 2;

/** Cuts a flat outline with holes into triangles. Returns indices into the outline followed by each hole. */
function triangulate(outer: V2[], holes: V2[][]): number[] {
  const all = [...outer, ...holes.flat()];
  let ring = outer.map((_, i) => i);
  const tris: number[] = [];
  if (!holes.length && outer.every((p, i) => turn2(p, outer[(i + 1) % outer.length], outer[(i + 2) % outer.length]) > -1e-7)) {
    for (let i = 1; i < outer.length - 1; i++) tris.push(0, i, i + 1);
    return tris;
  }
  let start = outer.length;
  const loops = holes.map((h) => {
    const ids = h.map((_, i) => start + i);
    start += h.length;
    return ids;
  });
  const hits = (a: V2, b: V2, c: V2, d: V2) => turn2(a, b, c) * turn2(a, b, d) < 0 && turn2(c, d, a) * turn2(c, d, b) < 0;
  const reach = (l: number[]) => Math.max(...l.map((i) => all[i][0]));
  loops.sort((a, b) => reach(b) - reach(a));
  // Join each hole to the outline with a seam, so one ring goes round everything.
  loops.forEach((loop, n) => {
    const from = loop.reduce((best, i, k) => (all[i][0] > all[loop[best]][0] ? k : best), 0);
    const p = all[loop[from]];
    const edges = [ring, ...loops.slice(n)].flatMap((l) => l.map((i, k) => [all[i], all[l[(k + 1) % l.length]]]));
    const near = ring.map((i, k) => [k, Math.hypot(all[i][0] - p[0], all[i][1] - p[1])]).sort((a, b) => a[1] - b[1]);
    const [to] = near.find(([k]) => !edges.some(([a, b]) => hits(p, all[ring[k]], a, b))) ?? near[0];
    ring = [...ring.slice(0, to + 1), ...loop.slice(from), ...loop.slice(0, from + 1), ...ring.slice(to)];
  });
  let guard = ring.length * 2;
  for (let i = 0; ring.length > 3 && guard > 0; ) {
    const n = ring.length, ids = [ring[i % n], ring[(i + 1) % n], ring[(i + 2) % n]];
    const [a, b, c] = ids.map((k) => all[k]);
    const same = (q: V2) => [a, b, c].some((r) => r[0] === q[0] && r[1] === q[1]);
    const ear = turn2(a, b, c) > 1e-9 && !ring.some((k) => {
      const q = all[k];
      return !same(q) && turn2(a, b, q) >= 0 && turn2(b, c, q) >= 0 && turn2(c, a, q) >= 0;
    });
    if (ear) {
      tris.push(...ids);
      ring.splice((i + 1) % n, 1);
      guard = ring.length * 2;
    } else {
      i++;
      guard--;
    }
    i %= ring.length;
  }
  if (ring.length === 3) tris.push(...ring);
  return tris;
}

/** A flat outline, facing the viewer. For labels, pictures and dial faces. */
export function card(outline: V2[]): Mesh {
  const o = area(outline) < 0 ? [...outline].reverse() : outline;
  return mesh(o.map(([x, y]) => [x, y, 0]), triangulate(o, []), { open: true });
}

/** Pushes an outline out along z, centred, with rounded edges. `holes` go right through. */
export function extrude(outline: V2[], depth: number, bevel = 0.02, holes: V2[][] = [], steps = 3): Mesh {
  const loops = [outline, ...holes].map((o, i) => (area(o) > 0 === (i === 0) ? o : [...o].reverse()));
  const points: V3[] = [], tris: number[] = [];
  const inset = (o: V2[], by: number): V2[] =>
    o.map((p, i) => {
      const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length];
      const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      const n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2];
      const k = by / Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
    });
  const rings: [number, number][] = [];
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * (Math.PI / 2);
    rings.push([bevel * (1 - Math.sin(a)), -depth / 2 + bevel * (1 - Math.cos(a))]);
  }
  const front = rings.map(([by, z]) => [by, -z] as [number, number]).reverse();
  const back = loops.map((o) => inset(o, bevel));
  loops.forEach((o) => {
    const base = points.length, n = o.length, layers = [...rings, ...front];
    for (const [by, z] of layers) for (const [x, y] of inset(o, by)) points.push([x, y, z]);
    for (let r = 0; r < layers.length - 1; r++)
      for (let i = 0; i < n; i++) {
        const a = base + r * n + i, b = base + r * n + ((i + 1) % n);
        tris.push(a, b, b + n, a, b + n, a + n);
      }
  });
  // The caps share the last ring's points, so the light rolls smoothly over the edge.
  const ids = (layer: number) => {
    let base = 0;
    return loops.flatMap((o) => {
      const list = o.map((_, i) => base + layer * o.length + i);
      base += (rings.length + front.length) * o.length;
      return list;
    });
  };
  const flat = triangulate(back[0], back.slice(1));
  const near = ids(rings.length + front.length - 1), far = ids(0);
  for (let i = 0; i < flat.length; i += 3) {
    tris.push(near[flat[i]], near[flat[i + 1]], near[flat[i + 2]], far[flat[i]], far[flat[i + 2]], far[flat[i + 1]]);
  }
  return mesh(points, tris);
}

/** A rounded box. `corner` rounds it seen from the front, `bevel` rounds the edges between front and sides. */
export const box = (w: number, h: number, d: number, bevel = 0.03, corner = bevel) => extrude(rect(w, h, Math.max(corner, bevel)), d, bevel);

/** Turns a profile of [radius, height] around the y axis. `wrap` runs a picture round the side, like a tin's label. */
export function lathe(profile: V2[], { sides = 48, wrap = false, crease }: { sides?: number; wrap?: boolean; crease?: number } = {}): Mesh {
  const points: V3[] = [], tris: number[] = [], uv: V2[] = [];
  const low = Math.min(...profile.map((p) => p[1])), high = Math.max(...profile.map((p) => p[1]));
  const n = wrap ? sides + 1 : sides;
  for (const [r, y] of profile)
    for (let i = 0; i < n; i++) {
      const a = (i / sides) * Math.PI * 2;
      points.push([Math.sin(a) * r, y, Math.cos(a) * r]);
      uv.push([i / sides, (y - low) / (high - low)]);
    }
  for (let r = 0; r < profile.length - 1; r++)
    for (let i = 0; i < sides; i++) {
      const a = r * n + i, b = r * n + ((i + 1) % n);
      tris.push(a, b, b + n, a, b + n, a + n);
    }
  return mesh(points, tris, { crease, uv: wrap ? uv : undefined });
}

/** A disc or drum standing on the y axis, with rounded rims. */
export const drum = (radius: number, height: number, bevel = 0.02, options?: Parameters<typeof lathe>[1]) =>
  lathe(rounded([[0, -height / 2], [radius, -height / 2], [radius, height / 2], [0, height / 2]], bevel, { open: true, steps: 4 }), options);

export const ball = (radius: number) =>
  lathe(Array.from({ length: 17 }, (_, i): V2 => [Math.sin((i / 16) * Math.PI) * radius, -Math.cos((i / 16) * Math.PI) * radius]), { sides: 32 });

/** A round bar along a path: cords, springs, handles and aerials. */
export function tube(path: V3[], radius: number, sides = 10): Mesh {
  const points: V3[] = [], tris: number[] = [];
  let normal: V3 = [0, 0, 0];
  path.forEach((p, i) => {
    const along = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
    if (i === 0) normal = unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const k = dot(normal, along);
    normal = unit([normal[0] - along[0] * k, normal[1] - along[1] * k, normal[2] - along[2] * k]);
    const side = cross(along, normal);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2, c = Math.cos(a) * radius, d = Math.sin(a) * radius;
      points.push([p[0] + normal[0] * c + side[0] * d, p[1] + normal[1] * c + side[1] * d, p[2] + normal[2] * c + side[2] * d]);
    }
    if (i) for (let s = 0; s < sides; s++) {
      const a = (i - 1) * sides + s, b = (i - 1) * sides + ((s + 1) % sides);
      tris.push(a, b, b + sides, a, b + sides, a + sides);
    }
  });
  const end = (path.length - 1) * sides;
  for (let s = 1; s < sides - 1; s++) tris.push(0, s + 1, s, end, end + s, end + s + 1);
  return mesh(points, tris, { crease: 60 });
}

/** A bendable surface: `at(u, v)` gives each point, u across and v up, both 0 to 1. For paper and bulging screens. */
export function sheet(at: (u: number, v: number) => V3, across = 24, up = 24): Mesh {
  const points: V3[] = [], uv: V2[] = [], tris: number[] = [];
  for (let j = 0; j <= up; j++)
    for (let i = 0; i <= across; i++) {
      points.push(at(i / across, j / up));
      uv.push([i / across, j / up]);
      if (i && j) {
        const d = j * (across + 1) + i, c = d - 1, b = d - across - 1, a = b - 1;
        tris.push(a, b, d, a, d, c);
      }
    }
  return mesh(points, tris, { uv, open: true, crease: 80 });
}

/** The front of a picture tube: a rounded rectangle that bulges towards the viewer. */
export function tubeFace(w: number, h: number, bulge = 0.08, corner = 0.16): Mesh {
  // Squash a square grid into rounded corners.
  return sheet((u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1;
    const px = x * Math.sqrt(1 - corner * y * y * x * x), py = y * Math.sqrt(1 - corner * x * x * y * y);
    return [(px * w) / 2, (py * h) / 2, bulge * (1 - x * x) * (1 - y * y * 0.9) + bulge * 0.25 * (2 - x * x - y * y)];
  }, 28, 22);
}

/* ---------- Stage ---------- */

export type MachineColors = Record<"background" | "surface" | "foreground" | "muted" | "border" | "accent" | "primary", Rgb> & { dark: boolean };

/** Everyday materials' colours, for the parts that shouldn't follow the theme. */
export const paint = {
  cream: [0.93, 0.89, 0.8], putty: [0.8, 0.77, 0.69], ink: [0.09, 0.09, 0.1], rubber: [0.13, 0.13, 0.14], steel: [0.72, 0.73, 0.75],
  chrome: [0.9, 0.91, 0.93], brass: [0.88, 0.68, 0.36], walnut: [0.4, 0.23, 0.13], paper: [0.97, 0.95, 0.9], black: [0.03, 0.03, 0.035],
  red: [0.8, 0.13, 0.1], amber: [1, 0.62, 0.15], green: [0.25, 0.9, 0.45],
} satisfies Record<string, Rgb>;

export const css = ([r, g, b]: Rgb, a = 1) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${a})`;
export const blend = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;
const luminance = ([r, g, b]: Rgb) => 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
/** Dark or light lettering, whichever reads better on a colour. */
export const inkOn = (c: Rgb): Rgb => (luminance(c) > 0.2 ? paint.ink : [0.98, 0.97, 0.95]);

/** Where something is. Change the fields at any time; children move with it. */
export type Joint = { at: V3; turn: V3; scale: number; hidden: boolean; parent?: Joint; world: Float32Array };

export type Finish = "smooth" | "grain" | "brushed" | "wood" | "holes" | "weave";
const finishes: Finish[] = ["smooth", "grain", "brushed", "wood", "holes", "weave"];

export type Look = {
  color?: Rgb | ((c: MachineColors) => Rgb);
  /** 0 is a mirror, 1 is chalk. */
  rough?: number;
  metal?: number;
  /** A clear lacquer on top, 0 to 1. */
  coat?: number;
  /** Shines with its own colour. 1 is as bright as a lit screen. */
  glow?: number;
  /** Below 1 it is glass, drawn after everything solid. */
  opacity?: number;
  finish?: Finish;
  /** Size of the finish's pattern. */
  finishScale?: number;
  picture?: Picture;
  /** The part of the picture to show: left, bottom, width and height, 0 to 1. */
  crop?: [number, number, number, number];
  /** Shows the picture on a tube screen. All values can change while it runs. */
  screen?: { on: number; noise: number; tear: number; lines: number };
  /** Lights up when the spot with this name is pointed at or focused. */
  spot?: string;
  noShadow?: boolean;
};
export type Part = Joint & { mesh: Mesh; look: Look };

/** A canvas used as a picture on a part. Call `draw()` when what it shows changes. */
export type Picture = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; draw: () => void; stale: boolean; texture?: WebGLTexture };
type Paint = (ctx: CanvasRenderingContext2D, colors: MachineColors) => void;

export type Lamp = { at: V3; color: Rgb; power: number };

export type Stage = {
  add: (shape: Mesh, look: Look, place?: { at?: V3; turn?: V3; scale?: number; on?: Joint }) => Part;
  /** An invisible joint to hang parts on. */
  joint: (at?: V3, on?: Joint, turn?: V3) => Joint;
  picture: (width: number, height: number, draw: Paint) => Picture;
  /** Ties a `<Spot>` to a box around a joint. */
  spot: (name: string, on: Joint, size: V3, at?: V3) => void;
  /** Two small lights, for screens and lit signs. */
  lamps: [Lamp, Lamp];
  colors: MachineColors;
  fonts: { sans: string; mono: string; display: string };
  /** True when the person prefers less motion: skip to the end of a movement. */
  still: boolean;
  /** Start drawing again after something changed. */
  wake: () => void;
  /** Where a joint is in the picture, in CSS pixels. */
  project: (on: Joint, at?: V3) => V2;
  /** Moves a number towards a goal, or straight there with `still`. */
  ease: (now: number, goal: number, speed: number, dt: number) => number;
  /** Moves the whole view. `yaw` and `pitch` are added to the resting angle, in radians. */
  look: { yaw: number; pitch: number; zoom: number; /** Moves the middle of the picture. */ shift: V3 };
};

/** Runs on every frame while awake. Return true while something still moves. */
export type MachineStep = (dt: number, time: number) => boolean;
export type MachineSetup = (stage: Stage) => MachineStep | void;

export type MachineView = {
  /** The point in the middle of the picture. */
  target: V3;
  /** Width and height that must fit. */
  size: V2;
  yaw?: number;
  pitch?: number;
  /** Lens angle in degrees. */
  lens?: number;
  /** How far dragging can turn it, in radians. 0 turns that off. */
  swing?: number;
};

function placed(j: Joint, out: Float32Array) {
  const [a, b, c] = j.turn, s = j.scale;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  // Turn around z, then x, then y.
  const m = [
    (cb * cc + sb * sa * sc) * s, ca * sc * s, (-sb * cc + cb * sa * sc) * s,
    (-cb * sc + sb * sa * cc) * s, ca * cc * s, (sb * sc + cb * sa * cc) * s,
    sb * ca * s, -sa * s, cb * ca * s,
    ...j.at,
  ];
  const p = j.parent?.world;
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 3; k++)
      out[i * 4 + k] = p ? p[k] * m[i * 3] + p[4 + k] * m[i * 3 + 1] + p[8 + k] * m[i * 3 + 2] + (i === 3 ? p[12 + k] : 0) : m[i * 3 + k];
  out[15] = 1;
}

const vertex = `
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aUv;
uniform mat4 uModel, uView; out vec3 vAt, vNormal, vLocal, vSide; out vec2 vUv;
void main(){ vec4 p=uModel*vec4(aAt,1.0); vAt=p.xyz; vNormal=mat3(uModel)*aNormal; vLocal=aAt; vSide=aNormal; vUv=aUv; gl_Position=uView*p; }`;

const fragment = `
precision highp sampler2DShadow;
in vec3 vAt, vNormal, vLocal, vSide; in vec2 vUv; out vec4 color;
uniform vec3 uEye, uCenter, uLampAt[2], uLampColor[2]; uniform vec4 uBase, uMatter, uFinish, uCrop, uScreen;
uniform vec2 uCanvas; uniform float uReach, uDark, uTime, uPicture, uFloor;
uniform mat3 uKey, uSky; uniform sampler2D uImage; uniform sampler2DShadow uKeyMap, uSkyMap;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float seen(sampler2DShadow map, mat3 to, vec3 p, vec3 n, float spread){
  vec3 q=to*(p+n*uReach*0.006-uCenter), m=to*n;
  vec2 slope=-m.xy/max(m.z,0.35);
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.2831, v=0.0;
  for(int i=0;i<14;i++){
    float r=sqrt((float(i)+0.5)/14.0)*spread, t=float(i)*2.39996+a;
    vec2 o=vec2(cos(t),sin(t))*r;
    float z=q.z+clamp(dot(slope,o),-spread,spread)+uReach*0.004+r*0.12;
    v+=texture(map,vec3((q.xy+o)/uReach*0.5+0.5,-z/uReach/3.0+0.5));
  }
  return v/14.0;
}
float softbox(vec3 d, vec3 c, vec3 u, vec2 h, float b){
  float z=dot(d,c); if(z<=0.0) return 0.0;
  vec2 p=abs(vec2(dot(d,u),dot(d,cross(c,u)))/z), e=1.0-smoothstep(h-b,h+b,p);
  return e.x*e.y*(h.x*h.y)/((h.x+b*0.6)*(h.y+b*0.6));
}
// A photo studio: a grey room with a big light overhead and a tall one on each side.
vec3 room(vec3 d, float r){
  float b=0.04+r*1.1;
  float g=mix(mix(0.2,0.42,smoothstep(-0.6-r,0.1+r,d.y)),0.62,smoothstep(0.0-r*0.5,0.9+r*0.3,d.y))*mix(1.0,0.55,uDark);
  g+=softbox(d,normalize(vec3(-0.15,1.0,0.45)),vec3(1,0,0),vec2(0.75,0.42),b)*2.6;
  g+=softbox(d,normalize(vec3(-1.0,0.35,0.55)),normalize(vec3(0.55,0.0,1.0)),vec2(0.22,0.8),b)*2.1;
  g+=softbox(d,normalize(vec3(1.0,0.25,0.35)),normalize(vec3(-0.35,0.0,1.0)),vec2(0.12,0.9),b)*1.7;
  g+=softbox(d,normalize(vec3(0.25,0.35,1.0)),vec3(1,0,0),vec2(0.9,0.5),b+0.25)*0.32;
  return vec3(g)*vec3(1.0,0.985,0.965);
}
void main(){
  if(uFloor>0.5){
    vec3 n=vec3(0,1,0);
    float far=length((vAt.xz-uCenter.xz)/uReach);
    float s=(1.0-seen(uKeyMap,uKey,vAt,n,uReach*0.07))*0.34+(1.0-seen(uSkyMap,uSky,vAt,n,uReach*0.26))*0.42;
    // Fade out before the canvas ends, so the shadow never shows a straight edge.
    vec2 rim=min(gl_FragCoord.xy,uCanvas-gl_FragCoord.xy)/uCanvas;
    s*=smoothstep(0.0,0.13,rim.x)*smoothstep(0.0,0.09,rim.y);
    color=vec4(0,0,0,s*(1.0-smoothstep(0.55,0.95,far))*mix(0.8,1.25,uDark));
    return;
  }
  vec3 n=normalize(vNormal), v=normalize(uEye-vAt);
  if(dot(n,v)<0.0) n=-n;
  vec3 base=uBase.rgb; float rough=uMatter.x, metal=uMatter.y, coat=uMatter.z, glow=uMatter.w, alpha=uBase.a;
  vec3 light=vec3(0);
  float kind=uFinish.x, scale=uFinish.y;
  vec3 fine=abs(normalize(vSide)); vec2 flat2=fine.z>0.6?vLocal.xy:fine.y>0.6?vLocal.xz:vLocal.zy; flat2*=scale;
  float px=fwidth(flat2.x)+fwidth(flat2.y);
  if(kind>0.5&&kind<1.5){ float k=clamp(1.2-px*70.0,0.0,1.0)*0.35; vec2 g=flat2*70.0; n=normalize(n+k*vec3(noise(g)-0.5,noise(g+7.0)-0.5,noise(g+13.0)-0.5)); }
  else if(kind>1.5&&kind<2.5){ float g=noise(vec2(flat2.x*4.0,flat2.y*260.0)); rough=clamp(rough+(g-0.5)*0.22,0.05,1.0); base*=0.93+g*0.12; }
  else if(kind>2.5&&kind<3.5){
    vec2 w=vec2(flat2.x*0.9,flat2.y*7.0); float warp=noise(w*0.6)*2.2;
    float rings=0.5+0.5*sin((w.y+warp)*4.2), pores=noise(vec2(flat2.x*9.0,flat2.y*190.0));
    base*=mix(0.62,1.18,rings*0.55+noise(w*vec2(3.0,2.0))*0.45)*(0.86+0.2*pores);
  } else if(kind>3.5&&kind<4.5){
    vec2 g=flat2*11.0; g.x+=0.5*step(1.0,mod(g.y,2.0)); float d=length(fract(g)-0.5), e=clamp(px*11.0,0.02,0.6);
    float hole=1.0-smoothstep(0.31-e,0.31+e,d); base*=1.0-hole*0.93; metal*=1.0-hole; coat*=1.0-hole; rough=mix(rough,1.0,hole);
  } else if(kind>4.5){
    vec2 g=flat2*26.0; float w=sin(g.x*3.1416)*sin(g.y*3.1416); base*=mix(1.0,0.72+0.4*w*w+0.18*noise(g*3.0),clamp(1.5-px*18.0,0.0,1.0));
  }
  base*=uFinish.z;
  vec2 uv=uCrop.xy+vUv*uCrop.zw;
  if(uPicture>1.5){
    // A tube screen: the beam opens from a dot to a line to a picture.
    vec2 c=vUv*2.0-1.0; float on=uScreen.x;
    c.y/=max(smoothstep(0.35,1.0,on),0.006); c.x/=max(smoothstep(0.0,0.4,on),0.006);
    float lines=uScreen.w, row=floor((c.y*0.5+0.5)*lines);
    c.x+=(hash(vec2(row,floor(uTime*30.0)))-0.5)*uScreen.z*0.12+sin(c.y*3.0+uTime*9.0)*uScreen.z*0.05;
    uv=c*0.5+0.5;
    float inside=step(abs(c.x),1.0)*step(abs(c.y),1.0)*step(0.001,on);
    vec3 p=vec3(texture(uImage,uv+vec2(0.0016,0)).r,texture(uImage,uv).g,texture(uImage,uv-vec2(0.0016,0)).b);
    p+=textureLod(uImage,uv,3.0).rgb*0.22+textureLod(uImage,uv,5.0).rgb*0.2;
    float snow=hash(vec2(floor(uv.x*lines*1.3),row)+fract(floor(uTime*24.0)*0.37)*vec2(37.0,17.0));
    p=mix(p,vec3(snow*snow*1.1),uScreen.y);
    float fade=clamp(1.6-fwidth(vUv.y)*lines*2.2,0.0,1.0);
    p*=1.0-fade*0.34*(0.5+0.5*cos(uv.y*lines*6.2831));
    vec3 stripe=0.5+0.5*cos(6.2831*(uv.x*lines*1.33+vec3(0.0,0.333,0.667)));
    p*=mix(vec3(1),0.72+0.56*stripe,fade*0.45);
    p+=vec3(1)*(1.0-smoothstep(0.0,0.9,on))*2.0*on;
    vec2 e=vUv*(1.0-vUv); p*=pow(clamp(e.x*e.y*18.0,0.0,1.0),0.28);
    light=p*inside*glow; base=vec3(0.012); rough=0.07; coat=0.0; metal=0.0;
  } else if(uPicture>0.5){
    vec4 t=texture(uImage,uv);
    light=t.rgb*glow; base=base*(1.0-t.a)+t.rgb; if(uFinish.w>0.5){ alpha=t.a; base=t.a>0.0?t.rgb/t.a:base; }
  } else light=base*glow;
  if(alpha<0.004) discard;
  vec3 l=uKey[0]*0.0; l=vec3(uKey[0][2],uKey[1][2],uKey[2][2]);
  float nv=max(dot(n,v),0.02), nl=max(dot(n,l),0.0);
  float sky=seen(uSkyMap,uSky,vAt,n,uReach*0.13), key=nl>0.0?seen(uKeyMap,uKey,vAt,n,uReach*0.012):0.0;
  float open=mix(0.28,1.0,sky);
  vec3 f0=mix(vec3(0.04),base,metal), body=base*(1.0-metal);
  float up=n.y*0.5+0.5;
  vec3 c=body*(mix(0.3,0.78,up)+0.16*max(n.z,0.0))*mix(1.0,0.72,uDark)*open;
  c+=body*nl*key*0.98*vec3(1.0,0.975,0.94);
  vec3 h=normalize(l+v); float nh=max(dot(n,h),0.0), a=max(rough*rough,0.003), d=nh*nh*(a*a-1.0)+1.0;
  float k=a*0.5, g=1.0/((nl*(1.0-k)+k)*(nv*(1.0-k)+k)*4.0), fr=pow(1.0-max(dot(h,v),0.0),5.0);
  vec3 shine=(f0+(1.0-f0)*fr)*min(a*a/(3.1416*d*d)*g,12.0)*nl*key*0.9;
  vec4 r=rough*vec4(-1.0,-0.0275,-0.572,0.022)+vec4(1.0,0.0425,1.04,-0.04);
  float q=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*q+r.zw;
  vec3 back=reflect(-v,n);
  shine+=room(back,rough)*(f0*ab.x+ab.y)*mix(0.3,1.0,sky);
  float cf=(0.04+0.96*pow(1.0-nv,5.0))*coat;
  c*=1.0-cf*0.6; shine=shine*(1.0-cf)+room(back,0.03)*cf*mix(0.3,1.0,sky);
  for(int i=0;i<2;i++){
    vec3 w=uLampAt[i]-vAt; float far=dot(w,w); w/=sqrt(far)+1e-4;
    float fall=1.0/(1.0+far*6.0/(uReach*uReach)*4.0);
    c+=body*uLampColor[i]*max(dot(n,w)*0.8+0.2,0.0)*fall;
    shine+=uLampColor[i]*f0*pow(max(dot(back,w),0.0),mix(90.0,4.0,rough))*fall*1.2;
  }
  vec3 o=c*alpha+shine+light;
  o=mix(o,1.0-exp(-(o-0.72)/0.42)*0.3+0.0,step(0.72,o)*1.0);
  o=pow(max(o,0.0),vec3(1.0/2.2))+(hash(gl_FragCoord.xy)-0.5)/255.0;
  float solid=alpha<1.0?clamp(alpha+max(shine.r,max(shine.g,shine.b)),0.0,1.0):1.0;
  color=vec4(min(o,vec3(solid)),solid);
}`;

type Program = { use: () => void; at: (name: string) => WebGLUniformLocation | null };

function program(gl: WebGL2RenderingContext, vs: string, fs: string): Program | null {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error("Machine shader failed:", gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  const known = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(p),
    at: (name) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
      return known.get(name)!;
    },
  };
}

const SHADOW = 1024;
const linear = (c: Rgb) => c.map((v) => Math.max(v, 0) ** 2.2);

/** Three directions of a light looking along `from`, as a column-by-column matrix from world to light. */
function facing(from: V3) {
  const z = unit(from), x = unit(cross([0, 1, 0.001], z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]);
}

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const main = program(gl, vertex, fragment);
  const depth = program(gl, vertex, "void main(){}");
  if (!main || !depth) return null;
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const maps = [0, 1].map(() => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    return { texture, frame };
  });
  const lights = [facing([-0.5, 0.95, 0.75]), facing([0.05, 1, 0.42])];
  const loaded = new Map<Mesh, WebGLVertexArrayObject>();
  const bind = (m: Mesh) => {
    let vao = loaded.get(m);
    if (!vao) {
      loaded.set(m, (vao = gl.createVertexArray()));
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
      [3, 3, 2].forEach((size, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, 32, [0, 12, 24][i]);
      });
    } else gl.bindVertexArray(vao);
  };
  const upload = (p: Picture) => {
    p.texture ??= gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, p.texture);
    if (!p.stale) return;
    p.stale = false;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, p.canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };
  const floor = card(rect(2, 2));
  // Parts without a picture still need something ordinary in the first slot.
  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const flat = new Float32Array(16);

  return {
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
    draw(parts: Part[], matrix: Float32Array, eye: V3, center: V3, reach: number, ground: number | null, moved: boolean, colors: MachineColors, lamps: Lamp[], lit: string | null, time: number) {
      gl.enable(gl.DEPTH_TEST);
      if (moved) {
        depth.use();
        gl.disable(gl.BLEND);
        gl.viewport(0, 0, SHADOW, SHADOW);
        maps.forEach(({ frame }, i) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          const l = lights[i], m = new Float32Array(16);
          for (let c = 0; c < 3; c++) m.set([l[c * 3] / reach, l[c * 3 + 1] / reach, (-l[c * 3 + 2] / reach) * (2 / 3)], c * 4);
          const shift = [0, 1, 2].map((r) => -(m[r] * center[0] + m[4 + r] * center[1] + m[8 + r] * center[2]));
          m.set([...shift, 1], 12);
          gl.uniformMatrix4fv(depth.at("uView"), false, m);
          for (const p of parts) {
            if (p.look.noShadow || (p.look.opacity ?? 1) < 1) continue;
            bind(p.mesh);
            gl.uniformMatrix4fv(depth.at("uModel"), false, p.world);
            gl.drawElements(gl.TRIANGLES, p.mesh.index.length, gl.UNSIGNED_INT, 0);
          }
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      main.use();
      maps.forEach(({ texture }, i) => {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(main.at("uImage"), 0);
      gl.uniform1i(main.at("uKeyMap"), 1);
      gl.uniform1i(main.at("uSkyMap"), 2);
      gl.uniformMatrix3fv(main.at("uKey"), false, lights[0]);
      gl.uniformMatrix3fv(main.at("uSky"), false, lights[1]);
      gl.uniformMatrix4fv(main.at("uView"), false, matrix);
      gl.uniform3fv(main.at("uEye"), eye);
      gl.uniform3fv(main.at("uCenter"), center);
      gl.uniform1f(main.at("uReach"), reach);
      gl.uniform2f(main.at("uCanvas"), canvas.width, canvas.height);
      gl.uniform1f(main.at("uDark"), colors.dark ? 1 : 0);
      gl.uniform1f(main.at("uTime"), time % 600);
      lamps.forEach((l, i) => {
        gl.uniform3fv(main.at(`uLampAt[${i}]`), l.at);
        gl.uniform3fv(main.at(`uLampColor[${i}]`), linear(l.color).map((v) => v * l.power));
      });
      gl.uniform1f(main.at("uFloor"), 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const drawPart = (p: Part) => {
        const { color = paint.cream, rough = 0.45, metal = 0, coat = 0, glow = 0, opacity = 1, finish = "smooth", finishScale = 1, picture, crop, screen, spot } = p.look;
        bind(p.mesh);
        if (picture) upload(picture);
        else gl.bindTexture(gl.TEXTURE_2D, blank);
        gl.uniformMatrix4fv(main.at("uModel"), false, p.world);
        gl.uniform4fv(main.at("uBase"), [...linear(typeof color === "function" ? color(colors) : color), opacity]);
        gl.uniform4f(main.at("uMatter"), rough, metal, coat, glow);
        gl.uniform4f(main.at("uFinish"), finishes.indexOf(finish), finishScale, spot && spot === lit ? 1.35 : 1, picture && opacity < 1 ? 1 : 0);
        gl.uniform4fv(main.at("uCrop"), crop ?? [0, 0, 1, 1]);
        gl.uniform1f(main.at("uPicture"), picture ? (screen ? 2 : 1) : 0);
        if (screen) gl.uniform4f(main.at("uScreen"), screen.on, screen.noise, screen.tear, screen.lines);
        gl.drawElements(gl.TRIANGLES, p.mesh.index.length, gl.UNSIGNED_INT, 0);
      };
      const clear = (p: Part) => (p.look.opacity ?? 1) < 1;
      gl.disable(gl.BLEND);
      for (const p of parts) if (!clear(p)) drawPart(p);
      gl.enable(gl.BLEND);
      if (ground !== null) {
        flat.set([reach, 0, 0, 0, 0, 0, -reach, 0, 0, 1, 0, 0, center[0], ground, center[2], 1]);
        bind(floor);
        gl.uniform1f(main.at("uFloor"), 1);
        gl.uniformMatrix4fv(main.at("uModel"), false, flat);
        gl.depthMask(false);
        gl.drawElements(gl.TRIANGLES, floor.index.length, gl.UNSIGNED_INT, 0);
        gl.uniform1f(main.at("uFloor"), 0);
      }
      gl.depthMask(false);
      for (const p of parts) if (clear(p)) drawPart(p);
      gl.depthMask(true);
      gl.bindVertexArray(null);
    },
  };
}

const colorNames = ["background", "surface", "foreground", "muted", "border", "accent", "primary"] as const;

/** Reads the theme as painted, so translucent colours come out as they look on the page. */
function readTheme(root: HTMLElement) {
  const probe = root.appendChild(document.createElement("span"));
  probe.hidden = true;
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  const colors = {} as MachineColors;
  let page = "";
  for (const name of colorNames) {
    probe.style.color = `var(--${name})`;
    const value = getComputedStyle(probe).color;
    page ||= value;
    for (const c of [page, value]) {
      pen.fillStyle = c;
      pen.fillRect(0, 0, 1, 1);
    }
    colors[name] = Array.from(pen.getImageData(0, 0, 1, 1).data.slice(0, 3), (v) => v / 255) as Rgb;
  }
  colors.dark = luminance(colors.background) < 0.2;
  const font = (name: string) => {
    probe.style.fontFamily = `var(${name})`;
    return getComputedStyle(probe).fontFamily;
  };
  const fonts = { sans: font("--body-font"), mono: font("--mono-font"), display: font("--display-font") };
  probe.remove();
  return { colors, fonts };
}

type Options = { view: MachineView; ground: number | null; still: boolean; paused: boolean; onFail: (failed: boolean) => void };

function createEngine(root: HTMLElement, host: HTMLElement, setup: MachineSetup, options: Options) {
  const { view } = options;
  const events = new AbortController();
  let canvas: HTMLCanvasElement | null = null;
  let renderer: ReturnType<typeof createRenderer> = null;
  let step: MachineStep | void;
  let stage: Stage | null = null;
  let parts: Part[] = [];
  let joints: Joint[] = [];
  let pictures: Picture[] = [];
  let spots = new Map<string, { on: Joint; corners: V3[] }>();
  let visible = false, dead = false, paused = options.paused;
  let time = 0, quality = 1, late = 0, rebuilds = 0;
  let matrix = new Float32Array(16);
  let lit: string | null = null;
  let size = { width: 0, height: 0 };
  // `lean` follows the pointer, `turned` is what dragging left behind.
  const now = { yaw: 0, pitch: 0 }, lean = { yaw: 0, pitch: 0 }, turned = { yaw: 0, pitch: 0 };
  let drag: { id: number; x: number; y: number } | null = null;
  const swing = view.swing ?? 0.55;
  const reach = Math.hypot(...view.size) * 0.72;

  const project = (on: Joint, [x, y, z]: V3 = [0, 0, 0]): V2 => {
    const w = on.world, m = matrix;
    const p = [0, 1, 2].map((k) => w[k] * x + w[4 + k] * y + w[8 + k] * z + w[12 + k]);
    const [cx, cy, , cw] = [0, 1, 2, 3].map((k) => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
    return [((cx / cw) * 0.5 + 0.5) * size.width, (0.5 - (cy / cw) * 0.5) * size.height];
  };

  const aim = () => {
    const extra = stage!.look;
    const yaw = (view.yaw ?? 0) + now.yaw + extra.yaw, pitch = clamp((view.pitch ?? 0.2) + now.pitch + extra.pitch, 0.02, 1.45);
    const focal = 1 / Math.tan(((view.lens ?? 24) * Math.PI) / 360), aspect = size.width / size.height;
    const far = Math.max(view.size[1] / 2, view.size[0] / 2 / aspect) * focal * (1 / extra.zoom);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x: V3 = [cy, 0, -sy], z: V3 = [sy * cp, sp, cy * cp], y = cross(z, x);
    const t = view.target.map((v, i) => v + extra.shift[i]) as V3, eye: V3 = [t[0] + z[0] * far, t[1] + z[1] * far, t[2] + z[2] * far];
    const near = Math.max(far - reach * 2, far * 0.05), end = far + reach * 3;
    const a = (end + near) / (near - end), b = (2 * end * near) / (near - end);
    for (let i = 0; i < 3; i++) matrix.set([(x[i] * focal) / aspect, y[i] * focal, z[i] * a, -z[i]], i * 4);
    const d = -dot(z, eye);
    matrix.set([(-dot(x, eye) * focal) / aspect, -dot(y, eye) * focal, d * a + b, -d], 12);
    return eye;
  };

  const placeSpots = () => {
    for (const el of root.querySelectorAll<HTMLElement>("[data-spot]")) {
      const spot = spots.get(el.dataset.spot!);
      let gone = !spot;
      for (let j: Joint | undefined = spot?.on; j; j = j.parent) gone ||= j.hidden;
      el.style.visibility = gone ? "hidden" : "";
      if (gone) continue;
      const at = spot!.corners.map((c) => project(spot!.on, c));
      const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
      const least = 24;
      const w = Math.max(least, Math.max(...xs) - Math.min(...xs)), h = Math.max(least, Math.max(...ys) - Math.min(...ys));
      const x = (Math.max(...xs) + Math.min(...xs) - w) / 2, y = (Math.max(...ys) + Math.min(...ys) - h) / 2;
      Object.assign(el.style, { left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` });
    }
  };

  const seenAt = new WeakMap<Joint, { key: string }>();
  const render = () => {
    if (!renderer || !stage || !canvas) return;
    size = { width: root.clientWidth, height: root.clientHeight };
    if (!size.width || !size.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    const w = Math.round(size.width * dpr), h = Math.round(size.height * dpr);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    const eye = aim();
    let moved = false;
    // Joints are made before whatever hangs on them, so one pass in order is enough.
    for (const j of joints) {
      let hidden = false;
      for (let p: Joint | undefined = j; p; p = p.parent) hidden ||= p.hidden;
      placed(j, j.world);
      const key = `${hidden}${j.world.join()}`;
      const last = seenAt.get(j);
      if (last?.key !== key) {
        moved = true;
        seenAt.set(j, { key });
      }
    }
    const shown = parts.filter((p) => {
      for (let j: Joint | undefined = p; j; j = j.parent) if (j.hidden) return false;
      return true;
    });
    renderer.draw(shown, matrix, eye, view.target, reach, options.ground, moved, stage.colors, stage.lamps, lit, time);
    placeSpots();
  };

  const loop = createLoop((dt) => {
    if (!visible || document.hidden || !stage) return false;
    const began = performance.now();
    let busy = false;
    if (!paused) {
      time += dt;
      busy = step?.(dt, time) ?? false;
    }
    for (const k of ["yaw", "pitch"] as const) {
      const goal = turned[k] + lean[k];
      now[k] = damp(now[k], goal, options.still ? Infinity : 7, dt);
      if (Math.abs(now[k] - goal) < 0.0004) now[k] = goal;
      else busy = true;
    }
    render();
    // Draw fewer pixels if frames keep arriving late.
    late = dt > 0.03 || performance.now() - began > 26 ? late + 1 : Math.max(0, late - 1);
    if (late > 20 && quality > 0.5) {
      quality *= 0.8;
      late = 0;
    }
    return busy;
  });

  const theme = () => {
    if (!stage) return;
    Object.assign(stage, readTheme(root));
    for (const p of pictures) p.draw();
    loop.start();
  };

  const build = () => {
    if (renderer || dead) return;
    canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 size-full";
    renderer = createRenderer(canvas);
    if (!renderer) {
      dead = true;
      return options.onFail(true);
    }
    host.replaceChildren(canvas);
    canvas.addEventListener("webglcontextlost", (e) => {
      if (e.target !== canvas) return;
      renderer = null;
      if (rebuilds++ < 3) setTimeout(() => !events.signal.aborted && build(), 400);
    });
    parts = [];
    joints = [];
    pictures = [];
    spots = new Map();
    matrix = new Float32Array(16);
    const none: Lamp = { at: [0, 0, 0], color: [0, 0, 0], power: 0 };
    const joint = (at: V3 = [0, 0, 0], on?: Joint, turn: V3 = [0, 0, 0]) => {
      const j: Joint = { at: [...at], turn: [...turn], scale: 1, hidden: false, parent: on, world: new Float32Array(16) };
      joints.push(j);
      return j;
    };
    stage = {
      ...readTheme(root),
      add(shape, look, { at, turn, scale = 1, on } = {}) {
        const part = Object.assign(joint(at, on, turn), { mesh: shape, look, scale }) as Part;
        parts.push(part);
        return part;
      },
      joint,
      picture(width, height, draw) {
        const sheet = Object.assign(document.createElement("canvas"), { width, height });
        const ctx = sheet.getContext("2d")!;
        const p: Picture = {
          canvas: sheet, ctx, stale: true,
          draw() {
            ctx.reset?.();
            ctx.clearRect(0, 0, width, height);
            draw(ctx, stage!.colors);
            p.stale = true;
          },
        };
        pictures.push(p);
        return p;
      },
      spot(name, on, [w, h, d], [x, y, z] = [0, 0, 0]) {
        const corners: V3[] = [];
        for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const k of [-0.5, 0.5]) corners.push([x + w * i, y + h * j, z + d * k]);
        spots.set(name, { on, corners });
      },
      lamps: [{ ...none }, { ...none }],
      still: options.still,
      wake: loop.start,
      project,
      ease: (from, goal, speed, dt) => {
        const next = options.still ? goal : damp(from, goal, speed, dt);
        return Math.abs(next - goal) < 0.0005 ? goal : next;
      },
      look: { yaw: 0, pitch: 0, zoom: 1, shift: [0, 0, 0] },
    };
    step = setup(stage);
    for (const p of pictures) p.draw();
    step?.(0, 0);
    render();
    loop.start();
  };

  const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => root.addEventListener(type, fn, { signal: events.signal });
  const spotOf = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-spot]") : null);
  const light = (name: string | null) => {
    if (lit === name) return;
    lit = name;
    loop.start();
  };
  on("pointerover", (e) => e.pointerType === "mouse" && light(spotOf(e)?.dataset.spot ?? null));
  on("focusin", (e) => (e.target as Element).matches(":focus-visible") && light(spotOf(e)?.dataset.spot ?? null));
  on("focusout", () => light(null));
  on("pointermove", (e) => {
    if (drag?.id === e.pointerId) {
      if (!root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
      turned.yaw = clamp(turned.yaw - (e.clientX - drag.x) * 0.006, -swing, swing);
      turned.pitch = clamp(turned.pitch + (e.clientY - drag.y) * 0.004, -0.2, 0.35);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      loop.start();
    } else if (e.pointerType === "mouse" && !options.still && !e.buttons) {
      const box = root.getBoundingClientRect();
      lean.yaw = -((e.clientX - box.left) / box.width - 0.5) * 0.16;
      lean.pitch = ((e.clientY - box.top) / box.height - 0.5) * 0.08;
      loop.start();
    }
  });
  on("pointerleave", () => {
    lean.yaw = lean.pitch = 0;
    light(null);
    loop.start();
  });
  on("pointerdown", (e) => {
    if (e.button || !swing || (e.target instanceof Element && e.target.closest("button, a, input, textarea, label, [data-spot]"))) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  for (const type of ["pointerup", "pointercancel"] as const) on(type, () => (drag = null));

  const watch = new IntersectionObserver(
    (entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) build();
      if (visible) loop.start();
    },
    { rootMargin: "30%" },
  );
  watch.observe(root);
  const sized = new ResizeObserver(() => stage && (visible ? render() : undefined));
  sized.observe(root);
  const themed = new MutationObserver(theme);
  const wrapper = root.closest("[data-theme]");
  for (const el of new Set([document.documentElement, wrapper])) if (el) themed.observe(el, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  document.addEventListener("visibilitychange", loop.start, { signal: events.signal });
  document.fonts?.ready.then(() => !events.signal.aborted && theme());

  return {
    wake: loop.start,
    pause(next: boolean) {
      paused = next;
      loop.start();
    },
    destroy() {
      events.abort();
      loop.stop();
      watch.disconnect();
      sized.disconnect();
      themed.disconnect();
      renderer?.dispose();
      renderer = null;
      host.replaceChildren();
    },
  };
}

/* ---------- React ---------- */

export type MachineProps = {
  /** Names the machine for screen readers. */
  label: string;
  /** Builds the machine. Keep it stable (useMemo or module scope): a new function builds it again. */
  setup: MachineSetup;
  view: MachineView;
  /** Height of the table it stands on. null leaves the shadow out. */
  ground?: number | null;
  /** Shows a pause button. Needed when something moves by itself for more than five seconds. */
  pausable?: boolean;
  /** `<Spot>`s, and anything else to lay over the picture. */
  children?: React.ReactNode;
  className?: string;
};

export function Machine({ label, setup, view, ground = 0, pausable = false, children, className }: MachineProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const host = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<ReturnType<typeof createEngine> | null>(null);
  const still = useReducedMotion();
  const [failed, setFailed] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const isPaused = React.useRef(false);
  React.useEffect(() => {
    const e = createEngine(root.current!, host.current!, setup, { view, ground, still, paused: isPaused.current, onFail: setFailed });
    engine.current = e;
    return () => e.destroy();
  }, [setup, view, ground, still]);
  // Spots that just appeared need placing.
  React.useEffect(() => engine.current?.wake());
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      data-failed={failed || undefined}
      className={cn("group/machine relative isolate touch-pan-y select-none", failed && "flex aspect-auto! h-auto! flex-wrap gap-2", className)}
    >
      <div ref={host} aria-hidden className={cn("absolute inset-0 -z-10 cursor-grab active:cursor-grabbing", failed && "hidden")} />
      {children}
      {pausable && !failed && (
        <button
          type="button"
          onClick={() => {
            isPaused.current = !paused;
            engine.current?.pause(!paused);
            setPaused(!paused);
          }}
          aria-label={paused ? "Play motion" : "Pause motion"}
          className={cn(
            "absolute right-2 bottom-2 z-20 grid size-8 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted transition-opacity duration-150 hover:text-foreground motion-reduce:transition-none",
            "opacity-0 group-focus-within/machine:opacity-100 group-hover/machine:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:opacity-100",
          )}
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            {paused ? <path d="M5 3l8 5-8 5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
          </svg>
        </button>
      )}
    </div>
  );
}

/** Keeps the first copy of a list until its contents change, so a list written inline doesn't rebuild the machine. */
export function useSame<T>(value: T): T {
  const [kept, keep] = React.useState(value);
  if (kept === value || JSON.stringify(kept) === JSON.stringify(value)) return kept;
  keep(value);
  return value;
}

/** Classes for anything laid over a part with `data-spot`. */
export const spotClass =
  "absolute size-6 cursor-pointer rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default group-data-failed/machine:static! group-data-failed/machine:h-auto! group-data-failed/machine:w-auto! group-data-failed/machine:border group-data-failed/machine:border-border group-data-failed/machine:bg-surface group-data-failed/machine:px-3 group-data-failed/machine:py-2 group-data-failed/machine:text-sm";

export type SpotProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "name"> & {
  /** The part it covers, as named with `stage.spot()`. */
  name: string;
  /** What it does, for screen readers. */
  label: string;
};

/** A real button that stays on top of a part of the machine. */
export function Spot({ name, label, className, ...props }: SpotProps) {
  return (
    <button type="button" data-spot={name} className={cn(spotClass, className)} {...props}>
      <span className="sr-only group-data-failed/machine:not-sr-only">{label}</span>
    </button>
  );
}

/**
 * Turning a knob by dragging round it. Spread the result on its `<Spot>`. `onTurn` gets the angle since
 * the last move, in radians, clockwise. A drag doesn't count as a click.
 */
export function useTurn(onTurn: (by: number) => void, { onStart, onEnd, center }: { onStart?: () => void; onEnd?: () => void; /** The element to turn round, when it isn't the spot itself. */ center?: string } = {}) {
  const state = React.useRef<{ angle: number; moved: number } | null>(null);
  const dragged = React.useRef(false);
  const angle = (e: React.PointerEvent<HTMLElement>) => {
    const el = (center && e.currentTarget.closest("[role=group]")?.querySelector(center)) || e.currentTarget;
    const b = el.getBoundingClientRect();
    return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
  };
  const end = () => {
    if (state.current && dragged.current) onEnd?.();
    state.current = null;
  };
  return {
    style: { touchAction: "none" } as React.CSSProperties,
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      if (e.button) return;
      state.current = { angle: angle(e), moved: 0 };
      dragged.current = false;
    },
    onPointerMove(e: React.PointerEvent<HTMLElement>) {
      const s = state.current;
      if (!s) return;
      const next = angle(e);
      const by = Math.atan2(Math.sin(next - s.angle), Math.cos(next - s.angle));
      s.angle = next;
      s.moved += Math.abs(by);
      if (s.moved < 0.08) return;
      if (!dragged.current) {
        dragged.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        onStart?.();
      }
      onTurn(by);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClickCapture(e: React.MouseEvent) {
      if (!dragged.current) return;
      dragged.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
  };
}

export type KnobProps = {
  /** The part it covers, as named with `stage.spot()`. */
  name: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** What screen readers say for a value, like "120 beats per minute". */
  format?: (value: number) => string;
  onChange: (value: number) => void;
};

/** A slider in the shape of a knob: drag up or right, scroll the arrow keys, or press Home and End. */
export function Knob({ name, label, value, min, max, step = (max - min) / 50, format, onChange }: KnobProps) {
  const from = React.useRef<{ x: number; y: number; value: number } | null>(null);
  const set = (to: number) => {
    const next = clamp(min + Math.round((to - min) / step) * step, min, max);
    if (next !== value) onChange(next);
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      data-spot={name}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(3))}
      aria-valuetext={format?.(value)}
      className={cn(spotClass, "cursor-ns-resize touch-none rounded-full")}
      onKeyDown={(e) => {
        const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
        if (by) set(value + by * step);
        else if (e.key === "Home") set(min);
        else if (e.key === "End") set(max);
        else return;
        e.preventDefault();
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: e.clientX, y: e.clientY, value };
      }}
      onPointerMove={(e) => {
        const f = from.current;
        if (f) set(f.value + ((e.clientX - f.x - (e.clientY - f.y)) / 140) * (max - min));
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
    >
      <span className="hidden group-data-failed/machine:inline">{label}</span>
    </div>
  );
}

/* ---------- Sound ---------- */

let audio: AudioContext | null = null;
/** The page's one audio context. Call it from a click or key press, or browsers keep it silent. */
export function sound() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

/** A short mechanical noise. `pitch` in hertz: 300 is a thud, 3000 is a tick. */
export function clack(pitch = 1800, seconds = 0.05, volume = 0.25) {
  const ctx = sound(), length = Math.ceil(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
  const from = new AudioBufferSourceNode(ctx, { buffer }), band = new BiquadFilterNode(ctx, { type: "bandpass", frequency: pitch, Q: 1.2 });
  from.connect(band).connect(new GainNode(ctx, { gain: volume })).connect(ctx.destination);
  from.start();
}

/** A bell. */
export function ding(pitch = 2100, seconds = 0.9, volume = 0.12) {
  const ctx = sound(), end = ctx.currentTime + seconds;
  for (const [ratio, part] of [[1, 1], [2.76, 0.4], [5.4, 0.15]]) {
    const gain = new GainNode(ctx, { gain: volume * part });
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    const tone = new OscillatorNode(ctx, { frequency: pitch * ratio });
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(end);
  }
}
