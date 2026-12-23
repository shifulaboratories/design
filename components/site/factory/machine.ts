import { clamp, lerp } from "@/lib/motion";
import { mix, seeded, type SceneColor, type SceneFrame } from "@/lib/scene";
import { spin, type Solid, type Vec3 } from "@/lib/solids";
import type { Box, Shot } from "./camera";
import type { Liquid, Pool } from "./liquid";
import { belt, BUILD, ease, job, MELT, part, PARTS, SHIP, shipped, smooth, START, STEP } from "./timeline";

/** Places along the belt. The belt runs along x, its top is at y = 0, and it carries things towards +x. */
const PITCH = 3.5;
const PRESS = PITCH;
const DESK = PITCH * 4;
const FLOOR = -1.15;
const THICK = 0.3;
/** Height the finished page is put together at. */
const RAISED = 0.35;
/** The biggest a part can be while it is on the belt. */
const ROOM = [2.7, 2.2] as const;
/** The same for a finished site on its way out, and the space between two of them. */
const CRATE = [4.6, 3.1] as const;
const GAP = 7;

const TANK: Vec3 = [0, 3.5, 0];
const MARK_SIZE = 1.6;
const STEEL: SceneColor = { css: "", rgb: [0.72, 0.74, 0.78] };
const INK: SceneColor = { css: "", rgb: [0.1, 0.1, 0.11] };
const PAPER: SceneColor = { css: "", rgb: [1, 1, 1] };

/** The page as laid out on the screen: where it is and where each part goes in it. */
export type Plan = { page: Box; parts: Box[] };

/** A slab with something printed on top: the middle of its top face, and scene units per CSS pixel. */
export type Face = { at: Vec3; unit: number };

export type Moment = {
  solids: Solid[];
  liquid: Liquid;
  /** One per part, with how much of the orange has cooled into the real thing. */
  parts: (Face & { cool: number })[];
  page: Face;
  /** The other finished sites, printed on slabs of CRATE's width. `shown` fades them in. */
  crates: (Face & { shown: number })[];
  center: Vec3;
  reach: number;
};

/** Client work is drawn as elements this many CSS pixels wide, in this shape. */
export const CRATE_BOX = { width: 800, height: 500 };

/** Scene units per CSS pixel while the page lies assembled. */
const pageUnit = ({ page }: Plan) => 5.4 / Math.max(page.width, page.height * 0.8);

const fit = (box: { width: number; height: number }, [w, d]: readonly [number, number]) => Math.min(w / box.width, d / box.height);

export function shots(f: SceneFrame, plan: Plan) {
  const wide = f.width > f.height;
  // The words sit under the picture on a tall screen and to the left of it on a wide one.
  const area = wide ? { w: f.width * 0.6, h: f.height * 0.86, x: f.width * 0.68, y: f.height * 0.54 } : { w: f.width, h: f.height * 0.56, x: f.width * 0.5, y: f.height * 0.385 };
  const shot = (target: Vec3, w: number, h: number, yaw: number, pitch: number, x = area.x, y = area.y): Shot => ({ target, scale: Math.min(area.w / w, area.h / h), yaw, pitch, x, y });
  const { page } = plan;
  const unit = pageUnit(plan);
  return {
    hero: shot([0.3, 3.05, 0], 6.2, 9, -0.62, 0.34),
    pour: shot([0.1, 1.45, 0], 4.8, 5, -0.8, 0.5),
    press: shot([PRESS + 0.2, 1.1, 0], 5, 5, -0.7, 0.5),
    line: shot([PITCH * 2.9, 0, 0], wide ? 10.5 : 7.4, wide ? 7 : 6.4, wide ? -0.75 : -0.98, 0.62),
    gather: shot([DESK, 0.3, 0], wide ? 9 : 8, 8, -0.4, 1.05, f.width / 2, f.height * 0.5),
    page: { target: [DESK, RAISED + THICK, 0], scale: 1 / unit, yaw: 0, pitch: Math.PI / 2, x: page.x + page.width / 2, y: page.y + page.height / 2 } satisfies Shot as Shot,
    ship: shot([DESK, 0.2, 0], wide ? 7.2 : 5.7, 5, wide ? -0.42 : -0.24, wide ? 0.78 : 0.98),
  };
}

const random = seeded(8);
const sparks = Array.from({ length: 26 }, (_, i) => ({ angle: (i / 26) * Math.PI * 2 + random() * 0.3, fast: 0.7 + random() * 0.9, up: 0.7 + random() * 1.1, size: 0.04 + random() * 0.05 }));

/** Everything in the factory at one moment. `at` is in screens of scrolling; see timeline.ts. */
export function moment(f: SceneFrame, at: number, plan: Plan, focus: number, idle: { splash: number; drip: number; yaw: number; pitch: number }): Moment {
  const { background, foreground, accent } = f.colors;
  const steel = mix(background, foreground, 0.2), shell = mix(background, foreground, 0.12), rubber = mix(background, foreground, 0.055);
  const solids: Solid[] = [];
  /** Machines far from what the camera is on sink into the dark. */
  const add = (p: Vec3, size: Vec3, color: { rgb: Vec3 }, more: Partial<Solid> = {}) => {
    const lost = ease(clamp((Math.abs(p[0] - focus) - 5.5) / 6));
    if (lost >= 1) return;
    solids.push({ round: 0.05, ...more, at: p, size, color: color.rgb.map((v, i) => lerp(v, background.rgb[i], lost)) as Vec3, glow: lerp(more.glow ?? 0, 1, lost) });
  };

  const moved = belt(at);
  const out = shipped(at);
  const built = part(at, BUILD);
  const packed = smooth(at, ...SHIP);
  const run = moved * PITCH + out * GAP + packed * 1.5;

  // The belt: slats, rails, rollers and legs.
  const slat = 0.35;
  for (let i = -36; i < 90; i++) {
    const x = i * slat + (run % slat);
    if (x > -12 && x < 28) add([x, -0.07, 0], [slat - 0.035, 0.14, 2.6], rubber, { round: 0.03 });
  }
  for (let x = -11; x < 28; x += 3.25) {
    for (const side of [-1, 1]) {
      add([x, -0.12, side * 1.42], [3.22, 0.34, 0.16], steel, { round: 0.06, metal: 0.5 });
      add([x, -0.72, side * 1.3], [0.2, 0.86, 0.2], shell);
    }
    for (let i = 0; i < 4; i++) {
      const turn = spin([0, 0, 1], -run * 3);
      add([x + i * 0.81 - 1.2, -0.32, 0], [0.34, 0.34, 2.72], shell, { round: 0.12, turn });
    }
  }
  add([8, FLOOR - 0.12, 0], [44, 0.2, 7], mix(background, foreground, 0.02), { round: 0.1, glow: 0.3 });

  // The tank: a cage that holds the liquid, with a nozzle under it.
  const post = 0.95;
  for (const x of [-1, 1]) for (const z of [-1, 1]) add([x * post, 3.5, z * post], [0.12, 1.9, 0.12], STEEL, { metal: 0.9 });
  for (const y of [2.6, 4.42]) {
    for (const s of [-1, 1]) {
      add([0, y, s * post], [2.04, 0.14, 0.16], STEEL, { metal: 0.9 });
      add([s * post, y, 0], [0.16, 0.14, 2.04], STEEL, { metal: 0.9 });
    }
  }
  add([0, 2.62, 0], [1.8, 0.1, 1.8], steel, { metal: 0.5 });
  add([0, 2.42, 0], [0.8, 0.34, 0.8], steel, { round: 0.17, metal: 0.6 });
  add([0, 2.24, 0], [0.5, 0.2, 0.5], accent, { round: 0.1, glow: 0.25 });
  add([0, 1.6, -2.05], [0.5, 5.5, 0.5], shell, { round: 0.1 });
  for (const y of [2.62, 4.2]) add([0, y, -1.5], [0.36, 0.24, 1.3], shell, { round: 0.08 });
  // Its gauge falls as the tank empties.
  const poured = Array.from({ length: PARTS }, (_, i) => (i ? job(at, i) : clamp((at - START + 0.12) / (STEP * 0.85))));
  const left = 1 - poured.reduce((a, b) => a + b, 0) / PARTS;
  const full = smooth(at, MELT[0] + 0.5, MELT[1]);
  for (let i = 0; i < 6; i++) add([0, 0.75 + i * 0.22, -1.77], [0.26, 0.13, 0.08], full * left * 6 > i + 0.2 ? accent : shell, { glow: full * left * 6 > i + 0.2 ? 0.9 : 0, round: 0.03 });

  // The press. It hangs from the far side, so finished parts slide out in front of it.
  const strike = Array.from({ length: PARTS }, (_, i) => job(at, i + 1));
  const now = strike.findIndex((q) => q > 0 && q < 1);
  const q = now < 0 ? 0 : strike[now];
  const down = ease(clamp(q / 0.22)) * (1 - ease(clamp((q - 0.36) / 0.3)));
  const head = lerp(2.5, 0.5, down);
  add([PRESS, head + 0.2, 0], [3, 0.4, 2.5], steel, { round: 0.08, metal: 0.45 });
  add([PRESS, head + 0.2, 1.255], [2.5, 0.12, 0.03], accent, { glow: 0.5 + down * 0.5, round: 0.01 });
  add([PRESS, head + 0.52, 0], [1.6, 0.26, 1.5], shell, { round: 0.08 });
  add([PRESS, (head + 4.1) / 2, 0], [0.52, 4 - head, 0.52], STEEL, { round: 0.26, metal: 1 });
  add([PRESS, 4.15, -0.6], [1.7, 0.7, 3.2], shell, { round: 0.16 });
  add([PRESS, 1.5, -2.05], [1.5, 5.3, 0.6], shell, { round: 0.12 });
  add([PRESS, 4.62, 0.4], [0.34, 0.3, 0.34], accent, { round: 0.15, glow: now < 0 ? 0.2 : 1 });
  // Drops fly out from under it as it lands.
  const burst = clamp((q - 0.2) / 0.42);
  if (burst > 0 && burst < 1)
    for (const p of sparks) {
      const far = 1 + burst * p.fast * 0.9;
      const s = p.size * (1 - burst * burst);
      add([PRESS + Math.cos(p.angle) * far * 1.4, 0.3 + 4 * p.up * burst * (0.8 - burst), Math.sin(p.angle) * far * 1.15], [s, s, s], accent, { round: s / 2, glow: 0.9 });
    }

  // Moulds and parts.
  const unit = pageUnit(plan);
  const { page } = plan;
  const pools: Liquid["pools"] = [null, null];
  let stream: Liquid["stream"] = [0, 0];
  const plate = lerp(DESK + 10, DESK, smooth(at, BUILD[0], BUILD[0] + 0.65));
  const sealed = at >= BUILD[1];

  const parts = plan.parts.map((box, i) => {
    const small = fit(box, ROOM);
    const x = (moved - i) * PITCH;
    const w = box.width * small, d = box.height * small;
    const pressed = strike[i];
    // The walls sink into the belt while the press is closed.
    const wall = 1 - clamp((pressed - 0.22) / 0.12);
    if (wall > 0) {
      const y = 0.21 - (1 - wall) * 0.5;
      const dark = mix(INK, STEEL, 0.4);
      for (const s of [-1, 1]) {
        add([x, y, s * (d / 2 + 0.05)], [w + 0.2, 0.42, 0.1], dark, { metal: 0.6, round: 0.04 });
        add([x + s * (w / 2 + 0.05), y, 0], [0.1, 0.42, d + 0.2], dark, { metal: 0.6, round: 0.04 });
      }
      add([x, 0.02, 0], [w + 0.08, 0.04, d + 0.08], INK, { round: 0.01 });
    }
    const fill = poured[i];
    if (fill > 0 && pressed < 0.3) {
      const land = i ? 0.14 : 0.2;
      const got = clamp((fill - land) / (1 - land));
      if (fill < 1) stream = [fill > 0.86 ? lerp(2.2, 0.25, ease((fill - 0.86) / 0.14)) : 2.2, lerp(2.2, 0.05 + got * THICK, Math.min(1, (fill / land) ** 1.6))];
      if (got > 0) {
        const spread = Math.min(1, Math.sqrt(got * 1.7));
        const tall = 0.05 + (THICK - 0.05) * got;
        const half: Vec3 = [Math.max(0.12, (w / 2) * spread), tall / 2, Math.max(0.12, (d / 2) * spread)];
        const pool: Pool = { at: [x, 0.04 + tall / 2, 0], half, round: Math.min(half[0], half[2], lerp(1, 0.07, ease(spread))) };
        // A round puddle is thinner than its corners are round, so the sides stay soft.
        pool.round = Math.min(pool.round, tall / 2);
        pools[fill < 1 ? 0 : 1] = pool;
      }
    }
    const cool = ease(clamp((pressed - 0.62) / 0.38));
    // Off the belt and onto the page, one after another.
    const go = ease(clamp((built - 0.18 - i * 0.07) / 0.5));
    const slot: Vec3 = [DESK + (box.x + box.width / 2 - page.x - page.width / 2) * unit, RAISED + THICK / 2, (box.y + box.height / 2 - page.y - page.height / 2) * unit];
    const s = lerp(small, unit, go);
    const middle: Vec3 = [lerp(x, slot[0], go), lerp(THICK / 2, slot[1], go) + Math.sin(go * Math.PI) * (0.9 + i * 0.12), lerp(0, slot[2], go)];
    if (pressed >= 0.3 && !sealed) {
      const slab = mix(accent, PAPER, clamp(cool * 1.6 - 0.5));
      solids.push({ at: middle, size: [box.width * s, THICK, box.height * s], round: 0.07, color: slab.rgb, glow: 0.75 * (1 - cool), metal: 0 });
    }
    return { at: [middle[0], middle[1] + THICK / 2, middle[2]] as Vec3, unit: s, cool };
  });

  // The page they land on. Once it is finished it shrinks onto the belt and leads the finished sites out.
  // A tall phone page gets more room than the wide ones.
  const crate = fit(page, page.height > page.width ? [CRATE[0], 4] : CRATE);
  const size = lerp(unit, crate, packed);
  const top = lerp(RAISED, 0.22, packed) + (sealed ? THICK * (1 - packed) : 0);
  const pageX = plate + out * GAP;
  if (built > 0) {
    const tone = sealed ? mix(PAPER, STEEL, 0.15) : { css: "", rgb: [0.98, 0.98, 0.98] as Vec3 };
    solids.push({ at: [pageX, top - 0.1, 0], size: [page.width * size + (sealed ? 0 : 0.02), 0.2, page.height * size + (sealed ? 0 : 0.02)], round: 0.05, color: tone.rgb, glow: 0.35 });
  }
  const crates = [1, 2].map((k) => {
    const x = DESK + (out - k) * GAP;
    const u = fit(CRATE_BOX, CRATE);
    const shown = clamp((x - (DESK - 6.2)) / 2.2) * part(at, [SHIP[1], SHIP[1] + 0.2]);
    if (shown > 0) solids.push({ at: [x, 0.12, 0], size: [CRATE_BOX.width * u, 0.2, CRATE_BOX.height * u], round: 0.05, color: mix(background, STEEL, shown).rgb, glow: 1 - shown });
    return { at: [x, 0.22, 0] as Vec3, unit: u, shown };
  });

  // The liquid: the logo floats, melts and drops into the tank, which then empties mould by mould.
  const melt = part(at, MELT);
  const drop = ease(clamp((melt - 0.35) / 0.5));
  const level = 0.05 + left * 0.7;
  const float = f.still ? 0 : Math.sin(f.time * 0.9) * 0.08 * (1 - melt);
  const y = lerp(6.3 + float, TANK[1], drop);
  const drip = f.still || melt > 0.05 ? 0 : idle.drip;
  return {
    solids, parts, crates,
    page: { at: [pageX, top, 0], unit: size },
    liquid: {
      melt,
      mark: [0, y, 0],
      size: MARK_SIZE,
      turn: { yaw: idle.yaw, pitch: idle.pitch, roll: f.time * 0.12 * (1 - melt) + melt * 2.5 },
      tank: { at: [0, 2.72 + level, 0], half: [0.86, level, 0.86], round: 0.2 },
      stream,
      pools,
      splash: idle.splash,
      drop: drip > 0 ? [0, lerp(4.95, 2.7, drip * drip), 0, 0.13 * Math.min(1, drip * 5)] : [0, 0, 0, 0],
    },
    center: [focus, 0.6, 0],
    reach: 7.5,
  };
}
