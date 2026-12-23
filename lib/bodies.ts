/**
 * Bodies: solid boxes and balls that fall, stack, topple and knock into each other in 3D. A small
 * rigid-body engine with no dependencies, made to be drawn with lib/solids.ts: every body has the
 * `at`, `size` and `turn` a solid needs.
 *
 * ```ts
 * const world = createWorld({ floor: 0 });
 * const crate = world.add({ at: [0, 2, 0], size: [1, 1, 1] });
 * world.step(dt);
 * solids.draw(f, camera, [{ ...crate, color }]);
 * ```
 *
 * Bodies at rest go to sleep, so a pile that has settled costs almost nothing. The world can also
 * record itself and play time backwards, which is a better reset than a fade.
 */
import { apply, dot, spin, compose, type Turn, type Vec3 } from "@/lib/solids";

export type BodyOptions = {
  at: Vec3;
  /** Full width, height and depth. For a ball, all three are its diameter. */
  size: Vec3;
  ball?: boolean;
  turn?: Turn;
  /** Mass per unit of volume. 1 is wood, 8 is steel. */
  density?: number;
  /** Never moves, but others bump into it. */
  fixed?: boolean;
  /** 0 is ice, 1 is rubber. */
  grip?: number;
  /** 0 lands dead, 0.8 bounces like a rubber ball. */
  bounce?: number;
  /** Rests in place until something touches it. */
  asleep?: boolean;
};

export type Body = {
  at: Vec3;
  size: Vec3;
  turn: Turn;
  ball: boolean;
  /** Speed in units per second, and turning speed in radians per second around each axis. */
  speed: Vec3;
  spin: Vec3;
  asleep: boolean;
  grip: number;
  bounce: number;
  /** 1 divided by mass. 0 can't be moved. */
  light: number;
  /** The same for turning, along the body's own axes. */
  loose: Vec3;
  /** Radius of the ball around it. */
  reach: number;
  calm: number;
};

/** One direction two bodies push each other in, with everything the solver needs worked out ahead. */
type Row = {
  along: Vec3;
  /** Turning speed that counts towards this direction, for each body. */
  armA: Vec3;
  armB: Vec3;
  /** Spin each body gains per unit of push. */
  turnA: Vec3;
  turnB: Vec3;
  /** Push needed per unit of speed. */
  weight: number;
  /** Push so far, kept between steps so stacks stand still. */
  push: number;
};
/** Where they touch, from the middle of a. `out` is the way they are pushed apart; the sides are friction. */
type Contact = { from: Vec3; out: Row; sides: [Row, Row]; goal: number };
type Pair = { a: Body; b: Body | null; contacts: Contact[]; seen: number };

const STEP = 1 / 120;
const ROUNDS = 10;
const SLOP = 0.004;
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a: Vec3, d: Vec3, k: number): Vec3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
const unit = (a: Vec3): Vec3 => {
  const long = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
/** Into the body's own directions. */
const inside = (t: Turn, v: Vec3): Vec3 => [dot(t[0], v), dot(t[1], v), dot(t[2], v)];

/** How a turning push at the middle of a body changes its spin. */
function loosen(body: Body, v: Vec3): Vec3 {
  const own = inside(body.turn, v);
  return apply(body.turn, [own[0] * body.loose[0], own[1] * body.loose[1], own[2] * body.loose[2]]);
}

type Hit = { normal: Vec3; points: { at: Vec3; depth: number }[] } | null;

/** Keeps the four points that span a contact patch best. */
function spread(points: { at: Vec3; depth: number }[], u: Vec3, v: Vec3) {
  if (points.length <= 4) return points;
  const best = [0, 0, 0, 0], score = [-Infinity, -Infinity, -Infinity, -Infinity];
  points.forEach(({ at }, i) => {
    const x = dot(at, u), y = dot(at, v);
    [x + y, x - y, -x - y, y - x].forEach((s, k) => s > score[k] && ((score[k] = s), (best[k] = i)));
  });
  return [...new Set(best)].map((i) => points[i]);
}

/** Where two boxes touch. The normal points from a to b. */
function boxes(a: Body, b: Body): Hit {
  const gap = minus(b.at, a.at);
  const ha = a.size, hb = b.size;
  let least = Infinity, normal: Vec3 = [0, 1, 0], kind = 0;
  const test = (axis: Vec3, code: number, bias: number) => {
    let ra = 0, rb = 0;
    for (let k = 0; k < 3; k++) {
      ra += Math.abs(dot(a.turn[k], axis)) * ha[k];
      rb += Math.abs(dot(b.turn[k], axis)) * hb[k];
    }
    const far = dot(gap, axis);
    const depth = (ra + rb) / 2 - Math.abs(far);
    if (depth < 0) return false;
    // Faces win ties against edges, or stacks would flicker between the two.
    if (depth * bias + (bias > 1 ? 0.002 : 0) < least - 1e-5) {
      least = depth;
      normal = far < 0 ? [-axis[0], -axis[1], -axis[2]] : axis;
      kind = code;
    }
    return true;
  };
  for (let k = 0; k < 3; k++) if (!test(a.turn[k], k, 1) || !test(b.turn[k], 3 + k, 1.02)) return null;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const axis = cross(a.turn[i], b.turn[j]);
      const long = Math.hypot(...axis);
      if (long > 0.05 && !test([axis[0] / long, axis[1] / long, axis[2] / long], 6 + i * 3 + j, 1.06)) return null;
    }

  if (kind >= 6) {
    // Edge against edge: the nearest points of the two edges.
    const i = Math.floor((kind - 6) / 3), j = (kind - 6) % 3;
    let p = a.at, q = b.at;
    for (let k = 0; k < 3; k++) {
      if (k !== i) p = along(p, a.turn[k], (Math.sign(dot(a.turn[k], normal)) * ha[k]) / 2);
      if (k !== j) q = along(q, b.turn[k], (-Math.sign(dot(b.turn[k], normal)) * hb[k]) / 2);
    }
    const u = a.turn[i], v = b.turn[j], w = minus(p, q);
    const uv = dot(u, v), below = 1 - uv * uv || 1e-6;
    const s = (uv * dot(v, w) - dot(u, w)) / below, t = (dot(v, w) - uv * dot(u, w)) / below;
    p = along(p, u, s);
    q = along(q, v, t);
    return { normal, points: [{ at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], depth: least }] };
  }

  // Face against face: cut the other box's nearest face to the outline of this one.
  const flip = kind >= 3;
  const own = flip ? b : a, other = flip ? a : b;
  const out: Vec3 = flip ? [-normal[0], -normal[1], -normal[2]] : normal;
  const axis = kind % 3;
  let near = 0, most = 0;
  for (let k = 0; k < 3; k++) {
    const d = dot(other.turn[k], out);
    if (Math.abs(d) > Math.abs(most)) [near, most] = [k, d];
  }
  const middle = along(other.at, other.turn[near], (-Math.sign(most) * other.size[near]) / 2);
  const e = other.turn[(near + 1) % 3], g = other.turn[(near + 2) % 3];
  const he = other.size[(near + 1) % 3] / 2, hg = other.size[(near + 2) % 3] / 2;
  let shape: Vec3[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => along(along(middle, e, x * he), g, y * hg));
  for (const k of [(axis + 1) % 3, (axis + 2) % 3])
    for (const side of [1, -1]) {
      const edge = own.turn[k], limit = own.size[k] / 2;
      const far = (p: Vec3) => side * dot(minus(p, own.at), edge) - limit;
      const cut: Vec3[] = [];
      shape.forEach((p, i) => {
        const q = shape[(i + 1) % shape.length];
        const dp = far(p), dq = far(q);
        if (dp <= 0) cut.push(p);
        if (dp * dq < 0) cut.push(along(p, minus(q, p), dp / (dp - dq)));
      });
      shape = cut;
    }
  const face = dot(own.at, out) + own.size[axis] / 2;
  const points = shape
    .map((p) => ({ p, depth: face - dot(p, out) }))
    .filter(({ depth }) => depth > -SLOP)
    .map(({ p, depth }) => ({ at: along(p, out, depth / 2), depth }));
  return points.length ? { normal, points: spread(points, own.turn[(axis + 1) % 3], own.turn[(axis + 2) % 3]) } : null;
}

function touch(a: Body, b: Body): Hit {
  if (a.ball && b.ball) {
    const gap = minus(b.at, a.at), far = Math.hypot(...gap), depth = (a.size[0] + b.size[0]) / 2 - far;
    if (depth < 0) return null;
    const normal = far ? unit(gap) : ([0, 1, 0] as Vec3);
    return { normal, points: [{ at: along(a.at, normal, a.size[0] / 2 - depth / 2), depth }] };
  }
  if (!a.ball && !b.ball) return boxes(a, b);
  const [box, ball] = a.ball ? [b, a] : [a, b];
  const own = inside(box.turn, minus(ball.at, box.at));
  const near = own.map((v, k) => Math.max(-box.size[k] / 2, Math.min(box.size[k] / 2, v))) as Vec3;
  let out = minus(own, near), far = Math.hypot(...out);
  let depth = ball.size[0] / 2 - far;
  if (depth < 0) return null;
  if (far < 1e-6) {
    // The middle of the ball is inside: leave by the nearest face.
    const k = [0, 1, 2].reduce((m, i) => (box.size[i] / 2 - Math.abs(own[i]) < box.size[m] / 2 - Math.abs(own[m]) ? i : m), 0);
    out = [0, 0, 0];
    out[k] = Math.sign(own[k]) || 1;
    far = 1;
    depth = ball.size[0] / 2 + box.size[k] / 2 - Math.abs(own[k]);
  }
  const normal = apply(box.turn, [out[0] / far, out[1] / far, out[2] / far]);
  const at = along(box.at, apply(box.turn, near), 1);
  return { normal: a.ball ? [-normal[0], -normal[1], -normal[2]] : normal, points: [{ at, depth }] };
}

const none: Vec3 = [0, 0, 0];
const square: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

export type WorldOptions = {
  /** Pull towards the floor, in units per second squared. */
  gravity?: number;
  /** Height of the floor. Leave out for none. */
  floor?: number;
  /** How fast things lose speed in the air, per second. */
  air?: number;
};

export function createWorld({ gravity = 18, floor, air = 0.15 }: WorldOptions = {}) {
  const bodies: Body[] = [];
  const pairs = new Map<number, Pair>();
  let clock = 0;
  let spare = 0;
  let film: Float32Array[] = [];
  let recording = false;
  let tape = 0;

  const add = ({ at, size, ball = false, turn = square, density = 1, fixed = false, grip = 0.55, bounce = 0.05, asleep = false }: BodyOptions): Body => {
    const [w, h, d] = size;
    const mass = density * (ball ? (Math.PI / 6) * w * w * w : w * h * d);
    const heavy: Vec3 = ball ? [0.1 * mass * w * w, 0.1 * mass * w * w, 0.1 * mass * w * w] : [(mass * (h * h + d * d)) / 12, (mass * (w * w + d * d)) / 12, (mass * (w * w + h * h)) / 12];
    const body: Body = {
      at: [...at], size: [...size], turn, ball, speed: [0, 0, 0], spin: [0, 0, 0], asleep, grip, bounce,
      light: fixed ? 0 : 1 / mass,
      loose: fixed ? [0, 0, 0] : (heavy.map((v) => 1 / v) as Vec3),
      reach: ball ? w / 2 : Math.hypot(w, h, d) / 2,
      calm: 0,
    };
    bodies.push(body);
    return body;
  };

  const wake = (body: Body) => {
    body.asleep = false;
    body.calm = 0;
  };
  const moves = (body: Body | null): body is Body => !!body && !body.asleep && body.light > 0;
  const row = (a: Body, b: Body | null, ra: Vec3, rb: Vec3, d: Vec3, kept: number): Row => {
    const armA = cross(ra, d), armB = cross(rb, d);
    const turnA = moves(a) ? loosen(a, armA) : none, turnB = moves(b) ? loosen(b, armB) : none;
    const ease = (moves(a) ? a.light + dot(turnA, armA) : 0) + (moves(b) ? b.light + dot(turnB, armB) : 0);
    return { along: d, armA, armB, turnA, turnB, weight: ease ? 1 / ease : 0, push: kept };
  };
  /** Speed at which the two bodies part along a row. */
  const parting = (a: Body, b: Body | null, r: Row) => {
    const d = r.along, v = a.speed, w = a.spin, m = r.armA;
    let out = -(d[0] * v[0] + d[1] * v[1] + d[2] * v[2] + m[0] * w[0] + m[1] * w[1] + m[2] * w[2]);
    if (b) {
      const v = b.speed, w = b.spin, m = r.armB;
      out += d[0] * v[0] + d[1] * v[1] + d[2] * v[2] + m[0] * w[0] + m[1] * w[1] + m[2] * w[2];
    }
    return out;
  };
  const push = (a: Body, b: Body | null, r: Row, k: number) => {
    const d = r.along;
    if (!a.asleep && a.light) {
      const v = a.speed, w = a.spin, t = r.turnA, m = k * a.light;
      v[0] -= d[0] * m; v[1] -= d[1] * m; v[2] -= d[2] * m;
      w[0] -= t[0] * k; w[1] -= t[1] * k; w[2] -= t[2] * k;
    }
    if (b && !b.asleep && b.light) {
      const v = b.speed, w = b.spin, t = r.turnB, m = k * b.light;
      v[0] += d[0] * m; v[1] += d[1] * m; v[2] += d[2] * m;
      w[0] += t[0] * k; w[1] += t[1] * k; w[2] += t[2] * k;
    }
  };

  const meet = (key: number, a: Body, b: Body | null, hit: NonNullable<Hit>) => {
    const old = pairs.get(key);
    const n = hit.normal;
    const u = unit(Math.abs(n[1]) > 0.7 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]));
    const v = cross(n, u);
    const pair: Pair = { a, b, contacts: [], seen: clock };
    const bounce = Math.max(a.bounce, b?.bounce ?? 0);
    const near = 0.06 * Math.min(a.reach, b?.reach ?? 1) + 0.01;
    for (const { at, depth } of hit.points) {
      const ra = minus(at, a.at), rb = b ? minus(at, b.at) : ra;
      // The same corner as last step keeps its push.
      const same = old?.contacts.find((c) => Math.hypot(c.from[0] - ra[0], c.from[1] - ra[1], c.from[2] - ra[2]) < near);
      const out = row(a, b, ra, rb, n, same?.out.push ?? 0);
      const closing = parting(a, b, out);
      pair.contacts.push({
        from: ra,
        out,
        sides: [row(a, b, ra, rb, u, same?.sides[0].push ?? 0), row(a, b, ra, rb, v, same?.sides[1].push ?? 0)],
        goal: Math.min(4, (0.16 / STEP) * Math.max(0, depth - SLOP)) + (closing < -1 ? -closing * bounce : 0),
      });
    }
    pairs.set(key, pair);
  };

  const step = () => {
    clock++;
    for (const b of bodies) {
      if (b.asleep || !b.light) continue;
      b.speed[1] -= gravity * STEP;
      const slow = 1 - air * STEP;
      for (let k = 0; k < 3; k++) {
        b.speed[k] *= slow;
        b.spin[k] *= slow - 0.4 * STEP;
      }
    }
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (floor !== undefined && !a.asleep && a.light && a.at[1] - a.reach < floor) {
        const points: { at: Vec3; depth: number }[] = [];
        if (a.ball) points.push({ at: [a.at[0], floor, a.at[2]], depth: floor - a.at[1] + a.reach });
        else
          for (let c = 0; c < 8; c++) {
            const p = along(a.at, apply(a.turn, [(c & 1 ? 0.5 : -0.5) * a.size[0], (c & 2 ? 0.5 : -0.5) * a.size[1], (c & 4 ? 0.5 : -0.5) * a.size[2]]), 1);
            if (p[1] < floor + SLOP) points.push({ at: [p[0], floor, p[2]], depth: floor - p[1] });
          }
        if (points.length && points.some((p) => p.depth > -SLOP)) meet(i * 4096 + 4095, a, null, { normal: [0, -1, 0], points: spread(points, [1, 0, 0], [0, 0, 1]) });
      }
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const idle = (x: Body) => x.asleep || !x.light;
        if (idle(a) && idle(b)) continue;
        const far = a.reach + b.reach;
        const dx = a.at[0] - b.at[0], dy = a.at[1] - b.at[1], dz = a.at[2] - b.at[2];
        if (dx * dx + dy * dy + dz * dz > far * far) continue;
        const hit = touch(a, b);
        if (!hit) continue;
        // A moving body wakes what it touches.
        for (const [x, y] of [[a, b], [b, a]]) if (x.asleep && Math.hypot(...y.speed) + Math.hypot(...y.spin) * y.reach > 0.25) wake(x);
        meet(i * 4096 + j, a, b, hit);
      }
    }
    const live: Pair[] = [];
    for (const [key, p] of pairs) {
      if (p.seen !== clock) pairs.delete(key);
      else live.push(p);
    }
    for (const { a, b, contacts } of live)
      for (const { out, sides } of contacts) for (const r of [out, ...sides]) push(a, b, r, r.push);
    for (let round = 0; round < ROUNDS; round++)
      for (const { a, b, contacts } of live) {
        const grip = Math.sqrt(a.grip * (b ? b.grip : 0.6));
        for (const { out, sides, goal } of contacts) {
          const limit = grip * out.push;
          for (const r of sides) {
            const before = r.push;
            r.push = Math.max(-limit, Math.min(limit, before - parting(a, b, r) * r.weight));
            push(a, b, r, r.push - before);
          }
          const before = out.push;
          out.push = Math.max(0, before - (parting(a, b, out) - goal) * out.weight);
          push(a, b, out, out.push - before);
        }
      }
    for (const b of bodies) {
      if (b.asleep || !b.light) continue;
      b.at = along(b.at, b.speed, STEP);
      const turning = Math.hypot(...b.spin);
      if (turning > 1e-5) {
        const [x, y] = compose(spin(unit(b.spin), turning * STEP), b.turn);
        // Square the axes up again, so rounding errors don't skew the box.
        const ux = unit(x), uz = unit(cross(ux, y));
        b.turn = [ux, cross(uz, ux), uz];
      }
      b.calm = Math.hypot(...b.speed) + turning * b.reach < 0.12 ? b.calm + STEP : 0;
      if (b.calm > 0.5) {
        b.asleep = true;
        b.speed = [0, 0, 0];
        b.spin = [0, 0, 0];
      }
    }
  };

  const snap = () => {
    const shot = new Float32Array(bodies.length * 9);
    bodies.forEach((b, i) => shot.set([...b.at, ...b.turn[0], ...b.turn[1]], i * 9));
    return shot;
  };
  const show = (shot: Float32Array, next: Float32Array, t: number) =>
    bodies.forEach((b, i) => {
      const v = Array.from({ length: 9 }, (_, k) => shot[i * 9 + k] + (next[i * 9 + k] - shot[i * 9 + k]) * t);
      b.at = [v[0], v[1], v[2]];
      const x = unit([v[3], v[4], v[5]]), z = unit(cross(x, [v[6], v[7], v[8]]));
      b.turn = [x, cross(z, x), z];
    });

  return {
    bodies,
    add,
    wake,
    /** Moves everything on by dt seconds, in small even steps. */
    step(dt: number) {
      spare = Math.min(spare + dt, 0.034);
      for (; spare >= STEP; spare -= STEP) step();
      if (!recording) return;
      tape += dt;
      // 30 frames a second is plenty to play back, for 40 seconds at most.
      if (tape >= 1 / 30 && film.length < 1200) {
        tape = 0;
        film.push(snap());
      }
    },
    /** True once nothing moves. */
    resting: () => bodies.every((b) => b.asleep || !b.light),
    /** Starts keeping track, so `rewind` can play it back. The present moment is where it will end up. */
    record() {
      recording = true;
      tape = 0;
      film = [snap()];
    },
    /** How much there is to play back, in seconds. */
    recorded: () => (film.length - 1) / 30,
    /** Puts everything where it was `seconds` after recording began. At 0 it is all back at rest where it started. */
    rewind(seconds: number) {
      if (!film.length) return;
      const at = Math.max(0, Math.min(film.length - 1, seconds * 30));
      const i = Math.min(film.length - 1, Math.floor(at));
      show(film[i], film[Math.min(film.length - 1, i + 1)], at - i);
      for (const b of bodies) {
        b.speed = [0, 0, 0];
        b.spin = [0, 0, 0];
        b.asleep = seconds <= 0;
      }
      pairs.clear();
      recording = false;
    },
  };
}

export type World = ReturnType<typeof createWorld>;
