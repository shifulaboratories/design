/**
 * Rope: a string, strap, cable or chain that swings, sags and can be pulled about. It is a row of
 * points that remember where they were (Verlet integration), kept a fixed distance apart. Works in
 * any unit, pixels or scene units, in 2D (leave z at 0) or 3D. No dependencies.
 *
 * ```ts
 * const rope = createRope({ points: 16, length: 220, from: [100, 0, 0] });
 * rope.pin(0, 100, 0);
 * rope.step(dt, { gravity: [0, 2400, 0] });
 * const [x, y] = rope.point(15); // the loose end
 * ```
 */
export type RopeForces = {
  gravity?: readonly [number, number, number];
  /** Share of speed kept each second, 0 to 1. Thick air is 0.1, a free swing is 0.7. */
  keep?: number;
  /** How hard it resists bending, 0 to 1. A thread is 0, a thick cable about 0.3. */
  stiff?: number;
};

export type RopeOptions = {
  points: number;
  length: number;
  /** Where it starts out. It hangs along `along` from here. */
  from?: readonly [number, number, number];
  along?: readonly [number, number, number];
};

const STEP = 1 / 180;

export function createRope({ points, length, from = [0, 0, 0], along = [0, 1, 0] }: RopeOptions) {
  const at = new Float32Array(points * 3);
  const was = new Float32Array(points * 3);
  const held = new Uint8Array(points);
  let link = length / (points - 1);
  let spare = 0;
  for (let i = 0; i < points; i++) for (let k = 0; k < 3; k++) at[i * 3 + k] = from[k] + along[k] * link * i;
  was.set(at);

  /** Pulls points i and j together or apart until they are `far` apart. `push` false only pulls. */
  const join = (i: number, j: number, far: number, strength: number, push = true) => {
    const a = i * 3, b = j * 3;
    const dx = at[b] - at[a], dy = at[b + 1] - at[a + 1], dz = at[b + 2] - at[a + 2];
    const long = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    if ((!push && long < far) || (held[i] && held[j])) return;
    const move = ((long - far) / long) * strength;
    const mine = held[i] ? 0 : held[j] ? 1 : 0.5, theirs = held[j] ? 0 : held[i] ? 1 : 0.5;
    at[a] += dx * move * mine;
    at[a + 1] += dy * move * mine;
    at[a + 2] += dz * move * mine;
    at[b] -= dx * move * theirs;
    at[b + 1] -= dy * move * theirs;
    at[b + 2] -= dz * move * theirs;
  };

  return {
    /** x, y and z of every point, one after another. */
    at,
    count: points,
    point: (i: number): [number, number, number] => [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]],
    /** Speed of a point, in units per second. */
    speed: (i: number): [number, number, number] => [0, 1, 2].map((k) => (at[i * 3 + k] - was[i * 3 + k]) / STEP) as [number, number, number],
    /** Holds a point in place. Call it again to move it. */
    pin(i: number, x: number, y: number, z = 0) {
      held[i] = 1;
      at.set([x, y, z], i * 3);
      was.set([x, y, z], i * 3);
    },
    free: (i: number) => void (held[i] = 0),
    /** Pushes a point, in units per second. */
    push(i: number, x: number, y: number, z = 0) {
      if (held[i]) return;
      was[i * 3] -= x * STEP;
      was[i * 3 + 1] -= y * STEP;
      was[i * 3 + 2] -= z * STEP;
    },
    setLength: (next: number) => void (link = next / (points - 1)),
    /** Moves it on by dt seconds, in small even steps. Returns the furthest any point moved, for telling when it is at rest. */
    step(dt: number, { gravity = [0, 0, 0], keep = 0.4, stiff = 0 }: RopeForces = {}) {
      spare = Math.min(spare + dt, 0.05);
      let most = 0;
      const slow = Math.pow(keep, STEP);
      for (; spare >= STEP; spare -= STEP) {
        most = 0;
        for (let i = 0; i < points; i++) {
          if (held[i]) continue;
          for (let k = i * 3, g = 0; g < 3; k++, g++) {
            const move = (at[k] - was[k]) * slow;
            was[k] = at[k];
            at[k] += move + gravity[g] * STEP * STEP;
            most = Math.max(most, Math.abs(move));
          }
        }
        for (let round = 0; round < 14; round++) {
          // Alternate ends, so neither end stretches more than the other.
          for (let n = 0; n < points - 1; n++) {
            const i = round % 2 ? points - 2 - n : n;
            join(i, i + 1, link, 1);
          }
          if (stiff) for (let i = 0; i < points - 2; i++) join(i, i + 2, link * 2, stiff);
        }
      }
      return most;
    },
  };
}

export type Rope = ReturnType<typeof createRope>;
