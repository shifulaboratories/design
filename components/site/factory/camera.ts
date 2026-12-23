import { lerp } from "@/lib/motion";
import { rotate, type SceneFrame } from "@/lib/scene";
import { dot, type Turn, type Vec3, type View } from "@/lib/solids";

/** One shot: what it looks at, how wide it is, and where on the screen its middle goes. */
export type Shot = {
  target: Vec3;
  /** CSS pixels per scene unit at the target. */
  scale: number;
  yaw: number;
  pitch: number;
  /** Where the target lands, in CSS pixels. */
  x: number;
  y: number;
};

export type Camera = View & { right: Vec3; up: Vec3; toward: Vec3; /** Lens and middle of the picture, for casting rays. */ focal: number; middle: [number, number] };

export const FOCAL = 1 / Math.tan((26 * Math.PI) / 360);

/** Blends two shots. The zoom is even to the eye because the scale blends as a ratio. */
export function between(a: Shot, b: Shot, t: number): Shot {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const n = (k: "yaw" | "pitch" | "x" | "y") => lerp(a[k], b[k], t);
  return {
    target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Vec3,
    scale: a.scale * (b.scale / a.scale) ** t,
    yaw: n("yaw"), pitch: n("pitch"), x: n("x"), y: n("y"),
  };
}

export function shoot(f: SceneFrame, { target, scale, yaw, pitch, x, y }: Shot): Camera {
  const aspect = f.width / f.height;
  const cols = [rotate(1, 0, 0, yaw, pitch), rotate(0, 1, 0, yaw, pitch), rotate(0, 0, 1, yaw, pitch)] as Turn;
  const row = (i: number): Vec3 => [cols[0][i], cols[1][i], cols[2][i]];
  const right = row(0), up = row(1), toward = row(2);
  const distance = (FOCAL * f.height) / 2 / scale;
  const near = distance * 0.05, far = distance * 8;
  const a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  const ox = (x / f.width) * 2 - 1, oy = 1 - (y / f.height) * 2;
  const matrix = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    const [px, py, pz] = i < 3 ? cols[i] : [-dot(right, target), -dot(up, target), -dot(toward, target) - distance];
    matrix.set([(px * FOCAL) / aspect - pz * ox, py * FOCAL - pz * oy, pz * a + (i === 3 ? b : 0), -pz], i * 4);
  }
  const eye = target.map((v, i) => v + toward[i] * distance) as Vec3;
  return {
    matrix, eye, right, up, toward, focal: FOCAL, middle: [ox, oy],
    project([px, py, pz]) {
      const [cx, cy, , w] = [0, 1, 2, 3].map((r) => matrix[r] * px + matrix[r + 4] * py + matrix[r + 8] * pz + matrix[r + 12]);
      return [(0.5 + cx / w / 2) * f.width, (0.5 - cy / w / 2) * f.height, w];
    },
    ray(sx, sy) {
      const u = (((sx / f.width) * 2 - 1 - ox) * aspect) / FOCAL, v = (1 - (sy / f.height) * 2 - oy) / FOCAL;
      return { from: eye, along: right.map((r, i) => r * u + up[i] * v - toward[i]) as Vec3 };
    },
  };
}

/** The box an element has in the layout, ignoring transforms, measured from `root`. */
export function layoutBox(root: HTMLElement, el: HTMLElement) {
  let x = 0, y = 0;
  for (let at: HTMLElement | null = el; at && at !== root; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y, width: el.offsetWidth, height: el.offsetHeight };
}
export type Box = ReturnType<typeof layoutBox>;

/**
 * The transform that lays an element flat on top of a slab: its middle at `at`, `unit` scene units per CSS
 * pixel. `box` is where the element sits without the transform; its transform-origin must be 0 0.
 */
export function lay(f: SceneFrame, { matrix: m }: View, box: Box, at: Vec3, unit: number) {
  // Clip space of the element's corner, and one pixel along each side.
  const row = (r: number, x: number, y: number, z: number, w: number) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12] * w;
  const corner: Vec3 = [at[0] - (box.width / 2) * unit, at[1], at[2] - (box.height / 2) * unit];
  const col = (x: number, y: number, z: number, w: number) => {
    const cw = row(3, x, y, z, w);
    const sx = ((row(0, x, y, z, w) + cw) / 2) * f.width, sy = ((cw - row(1, x, y, z, w)) / 2) * f.height;
    return [sx - box.x * cw, sy - box.y * cw, 0, cw];
  };
  const o = col(...corner, 1);
  const n = o[3];
  const cells = [...col(unit, 0, 0, 0), ...col(0, 0, unit, 0), 0, 0, n, 0, ...o];
  return `matrix3d(${cells.map((v) => +(v / n).toFixed(7)).join(",")})`;
}
