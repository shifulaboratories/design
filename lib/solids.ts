/**
 * Solids: draws rounded boxes with real light, reflections and shadows, for scenes built in
 * lib/scene.tsx. One box can be a bar, a slab, a pill or, with `round` at half its size, a ball.
 * Hundreds of them cost two draw calls. Plain WebGL 2, no 3D library.
 *
 * ```ts
 * const solids = createSolids(canvas);
 * draw(f) {
 *   const camera = view(f, { target: [0, 1, 0], width: 6, height: 4 });
 *   solids.draw(f, camera, [{ at: [0, 1, 0], size: [1, 2, 1], round: 0.1, color: f.colors.accent.rgb }], { floor: 0 });
 *   const [x, y] = camera.project([0, 2, 0]); // where to put a label
 * }
 * ```
 */
import { createProgram, rotate, type SceneFrame } from "@/lib/scene";

export type Vec3 = [number, number, number];
/** The three directions a turned box's own axes point in. */
export type Turn = [Vec3, Vec3, Vec3];

export type Solid = {
  /** Its middle. y points up. */
  at: Vec3;
  /** Full width, height and depth. */
  size: Vec3;
  /** Corner radius. Half the size makes a ball. */
  round?: number;
  turn?: Turn;
  /** Red, green and blue, 0 to 1, like a theme colour's `rgb`. */
  color: Vec3;
  /** 0 is lit by the scene, 1 shines with its own colour. */
  glow?: number;
  /** 0 is satin plastic, 1 is polished metal. */
  metal?: number;
  /** Below 1 it is drawn as tinted glass, after everything solid. */
  opacity?: number;
};

export type ViewOptions = {
  /** The point in the middle of the picture. */
  target?: Vec3;
  /** Space that must fit across and up, in scene units. */
  width?: number;
  height?: number;
  /** Points that must be in the picture. The camera backs off until they are, whatever the turn. */
  fit?: Vec3[];
  /** Lens angle in degrees. Small is flat like a drawing, large is dramatic. */
  lens?: number;
  /** Replace the frame's own turn. */
  yaw?: number;
  pitch?: number;
};

export type View = {
  matrix: Float32Array;
  eye: Vec3;
  /** Where a point lands, in CSS pixels, with its distance from the viewer. */
  project: (point: Vec3) => [x: number, y: number, distance: number];
  /** The line of sight through a pixel. */
  ray: (x: number, y: number) => { from: Vec3; along: Vec3 };
};

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Turn by an angle in radians around an axis of length 1. */
export function spin([x, y, z]: Vec3, angle: number): Turn {
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [
    [t * x * x + c, t * x * y + s * z, t * x * z - s * y],
    [t * x * y - s * z, t * y * y + c, t * y * z + s * x],
    [t * x * z + s * y, t * y * z - s * x, t * z * z + c],
  ];
}

/** A point or direction, turned. */
export const apply = (t: Turn, [x, y, z]: Vec3): Vec3 => [
  t[0][0] * x + t[1][0] * y + t[2][0] * z,
  t[0][1] * x + t[1][1] * y + t[2][1] * z,
  t[0][2] * x + t[1][2] * y + t[2][2] * z,
];

/** Turn by `first`, then by `second`. */
export const compose = (second: Turn, first: Turn): Turn => [apply(second, first[0]), apply(second, first[1]), apply(second, first[2])];

const still: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** Points a camera at the scene, far enough back for `width` by `height` to fit. */
export function view(f: SceneFrame, { target = [0, 0, 0], width = 0, height = 0, fit = [], lens = 26, yaw = f.yaw, pitch = f.pitch }: ViewOptions): View {
  const focal = 1 / Math.tan((lens * Math.PI) / 360);
  const aspect = f.width / f.height;
  // Rows of the turn that puts the world in front of the viewer.
  const cols = [rotate(1, 0, 0, yaw, pitch), rotate(0, 1, 0, yaw, pitch), rotate(0, 0, 1, yaw, pitch)] as Turn;
  const back = (v: Vec3): Vec3 => [dot(cols[0], v), dot(cols[1], v), dot(cols[2], v)];
  const moved = apply(cols, target);
  const distance = fit.reduce(
    (most, p) => {
      const [x, y, z] = apply(cols, p).map((v, i) => v - moved[i]);
      return Math.max(most, z + Math.max(Math.abs(x) / aspect, Math.abs(y)) * focal);
    },
    Math.max(height / 2, width / 2 / aspect) * focal,
  );
  const near = distance * 0.05, far = distance * 8;
  const a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  const matrix = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    const [x, y, z] = i < 3 ? cols[i] : [-moved[0], -moved[1], -moved[2] - distance];
    matrix.set([(x * focal) / aspect, y * focal, z * a + (i === 3 ? b : 0), -z], i * 4);
  }
  const away = back([0, 0, distance]);
  const eye: Vec3 = [target[0] + away[0], target[1] + away[1], target[2] + away[2]];
  return {
    matrix,
    eye,
    project(p) {
      const [x, y, z] = apply(cols, p).map((v, i) => v - moved[i]);
      const d = distance - z;
      return [(0.5 + (x * focal) / aspect / d / 2) * f.width, (0.5 - (y * focal) / d / 2) * f.height, d];
    },
    ray(x, y) {
      const along = back([(((x / f.width) * 2 - 1) * aspect) / focal, (1 - (y / f.height) * 2) / focal, -1]);
      return { from: eye, along };
    },
  };
}

/** Which box a pixel is over, or -1. Ignores `turn`, so use it for upright boxes. */
export function pick(camera: View, x: number, y: number, boxes: Pick<Solid, "at" | "size">[]) {
  const { from, along } = camera.ray(x, y);
  let best = -1, closest = Infinity;
  boxes.forEach(({ at, size }, i) => {
    let near = 0, far = Infinity;
    for (let k = 0; k < 3; k++) {
      const p = (at[k] - size[k] / 2 - from[k]) / along[k], q = (at[k] + size[k] / 2 - from[k]) / along[k];
      near = Math.max(near, Math.min(p, q));
      far = Math.min(far, Math.max(p, q));
    }
    if (near <= far && near < closest) [best, closest] = [i, near];
  });
  return best;
}

const body = `
layout(location = 0) in vec3 aCorner; layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 iAt; layout(location = 3) in vec3 iHalf;
layout(location = 4) in vec3 iX; layout(location = 5) in vec3 iY; layout(location = 6) in vec3 iZ;
layout(location = 7) in vec4 iColor; layout(location = 8) in vec2 iLook;
vec3 place(out vec3 n) {
  mat3 turn = mat3(iX, iY, iZ);
  n = turn * aNormal;
  return turn * (aCorner * (iHalf - iAt.w)) + n * iAt.w + iAt.xyz;
}`;

const vertex = `${body}
uniform mat4 uView, uSun;
out vec3 vNormal, vAt, vLit; out vec4 vColor; out vec2 vLook;
void main() {
  vAt = place(vNormal);
  vColor = iColor; vLook = iLook;
  // Nudged off the surface, so a face doesn't shade itself.
  vLit = (uSun * vec4(vAt + vNormal * 0.02, 1.0)).xyz * 0.5 + 0.5;
  gl_Position = uView * vec4(vAt, 1.0);
}`;

const shade = `
uniform mediump sampler2DShadow uShadow; uniform float uTexel;
float sunlight(vec3 at) {
  if (any(greaterThan(abs(at.xy - 0.5), vec2(0.5)))) return 1.0;
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    // Spiral of samples, wider than one texel, for a soft edge.
    float a = float(i) * 2.4, r = sqrt(float(i) + 0.5) * 0.9;
    sum += texture(uShadow, vec3(at.xy + vec2(cos(a), sin(a)) * r * uTexel, at.z - 0.0015));
  }
  return sum / 12.0;
}`;

const fragment = `${shade}
uniform vec3 uEye, uToSun, uAir; uniform float uDark;
in vec3 vNormal, vAt, vLit; in vec4 vColor; in vec2 vLook; out vec4 color;
/** A photo studio to reflect: a big window, a strip light and a bright ceiling. */
float studio(vec3 r) {
  float window = smoothstep(0.5, 0.3, abs(r.x + 0.45)) * smoothstep(0.32, 0.14, abs(r.y - 0.5)) * smoothstep(-0.2, 0.1, r.z);
  float strip = smoothstep(0.16, 0.03, abs(r.x - 0.72)) * smoothstep(-0.7, 0.2, r.y);
  return window * 1.3 + strip * 0.7 + smoothstep(-0.1, 1.0, r.y) * 0.35;
}
void main() {
  vec3 n = normalize(vNormal), look = normalize(uEye - vAt), r = reflect(-look, n);
  float glow = vLook.x, metal = vLook.y;
  float edge = pow(1.0 - max(dot(n, look), 0.0), 4.0);
  float sun = max(dot(n, uToSun), 0.0);
  sun *= sun > 0.0 ? sunlight(vLit) : 1.0;
  vec3 base = pow(vColor.rgb, vec3(2.2)), air = pow(uAir, vec3(2.2));
  vec3 sky = mix(vec3(0.34), vec3(0.5) + air * 0.12, n.y * 0.5 + 0.5) * mix(1.0, 0.8, uDark);
  vec3 lit = base * (sky + sun * 0.68) * (1.0 - metal * 0.45);
  float shine = studio(r) * mix(0.35, 1.0, clamp(sun * 2.0 + 0.3, 0.0, 1.0));
  lit += mix(vec3(0.05 + edge * 0.5), base * 1.1 + edge * 0.4, metal) * shine * mix(0.55, 1.0, metal);
  float high = pow(max(dot(n, normalize(look + uToSun)), 0.0), mix(60.0, 140.0, metal));
  lit += high * sun * mix(0.25, 0.9, metal);
  lit = mix(lit, base * (1.0 + edge * 0.4), clamp(glow, 0.0, 1.0));
  float a = vColor.a < 1.0 ? clamp(vColor.a + edge * 0.5 + shine * 0.12, 0.0, 1.0) : 1.0;
  color = vec4(pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2)) * a, a);
}`;

const floorVertex = `
uniform mat4 uView, uSun; uniform vec4 uFloor; out vec3 vLit; out vec2 vSpot;
void main() {
  vSpot = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec4 at = vec4(uFloor.x + vSpot.x * uFloor.w, uFloor.y, uFloor.z + vSpot.y * uFloor.w, 1.0);
  vLit = (uSun * at).xyz * 0.5 + 0.5;
  gl_Position = uView * at;
}`;
const floorFragment = `${shade}
uniform float uDepth; in vec3 vLit; in vec2 vSpot; out vec4 color;
void main() { color = vec4(0.0, 0.0, 0.0, (1.0 - sunlight(vLit)) * uDepth * smoothstep(1.0, 0.6, length(vSpot))); }`;

const FLOATS = 22;
const SHADOW = 1024;

/** A cube's surface with its corners and edges cut finely enough to round them. */
function roundedCube(steps: number) {
  const line: [sign: number, slope: number][] = [];
  for (let i = 0; i <= steps; i++) line.push([-1, Math.tan((i / steps - 1) * (Math.PI / 4))]);
  for (let i = 0; i <= steps; i++) line.push([1, Math.tan((i / steps) * (Math.PI / 4))]);
  const points: number[] = [], faces: number[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const side of [1, -1]) {
      const start = points.length / 6;
      for (const [su, u] of line)
        for (const [sv, v] of line) {
          const corner = [0, 0, 0], n = [0, 0, 0], long = Math.hypot(u, v, 1);
          corner[axis] = side;
          corner[(axis + 1) % 3] = su;
          corner[(axis + 2) % 3] = sv;
          n[axis] = side / long;
          n[(axis + 1) % 3] = u / long;
          n[(axis + 2) % 3] = v / long;
          points.push(...corner, ...n);
        }
      const w = line.length;
      for (let i = 0; i < w - 1; i++)
        for (let j = 0; j < w - 1; j++) {
          const a = start + i * w + j, b = a + w;
          faces.push(...(side > 0 ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1]));
        }
    }
  return { points: new Float32Array(points), faces: new Uint16Array(faces) };
}

/** The dark share of a frame's theme: 1 on dark backgrounds, 0 on light ones. */
export const isDark = (f: SceneFrame) => {
  const { background, foreground } = f.colors;
  return foreground.rgb[0] + foreground.rgb[1] + foreground.rgb[2] > background.rgb[0] + background.rgb[1] + background.rgb[2];
};

/**
 * `steps` is how finely corners are cut: 3 suits small bevels, 6 suits balls.
 * Returns null where WebGL 2 isn't available.
 */
export function createSolids(canvas: HTMLCanvasElement, { steps = 3 }: { steps?: number } = {}) {
  const main = createProgram(canvas, vertex, fragment);
  if (!main) return null;
  const depth = createProgram(canvas, `${body}\nuniform mat4 uSun; void main() { vec3 n; gl_Position = uSun * vec4(place(n), 1.0); }`, "void main() {}");
  const ground = createProgram(canvas, floorVertex, floorFragment);
  if (!depth || !ground) return null;
  const { gl } = main;

  const mesh = roundedCube(steps);
  const shape = gl.createVertexArray();
  const empty = gl.createVertexArray();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.faces, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [4, 3, 3, 3, 3, 4, 2].reduce((offset, size, i) => {
    gl.enableVertexAttribArray(i + 2);
    gl.vertexAttribPointer(i + 2, size, gl.FLOAT, false, FLOATS * 4, offset * 4);
    gl.vertexAttribDivisor(i + 2, 1);
    return offset + size;
  }, 0);

  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const [key, value] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  const buffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let data = new Float32Array(64 * FLOATS);
  const load = (list: Solid[]) => {
    if (data.length < list.length * FLOATS) data = new Float32Array(list.length * FLOATS * 2);
    list.forEach(({ at, size, round = 0.04, turn = still, color, glow = 0, metal = 0, opacity = 1 }, i) => {
      const r = Math.min(round, size[0] / 2, size[1] / 2, size[2] / 2);
      data.set([...at, r, size[0] / 2, size[1] / 2, size[2] / 2, ...turn[0], ...turn[1], ...turn[2], ...color, opacity, glow, metal], i * FLOATS);
    });
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, list.length * FLOATS), gl.DYNAMIC_DRAW);
  };
  const stamp = (count: number) => gl.drawElementsInstanced(gl.TRIANGLES, mesh.faces.length, gl.UNSIGNED_SHORT, 0, count);
  const matrix = (p: NonNullable<typeof main>, name: string, value: Float32Array) => gl.uniformMatrix4fv(gl.getUniformLocation(p.program, name), false, value);

  return {
    draw(
      f: SceneFrame,
      camera: View,
      solids: Solid[],
      {
        center = [0, 0, 0],
        reach = 5,
        floor,
        shadow = isDark(f) ? 0.5 : 0.2,
        sun = [-0.36, 1, 0.42],
      }: {
        /** Shadows cover everything within `reach` of `center`. Tighter is sharper. */
        center?: Vec3;
        reach?: number;
        /** Height of an invisible floor that catches shadows. */
        floor?: number;
        /** How dark the floor's shadow is. */
        shadow?: number;
        /** Direction towards the light. */
        sun?: Vec3;
      } = {},
    ) {
      const long = Math.hypot(...sun);
      const to = sun.map((v) => v / long) as Vec3;
      const flat = Math.hypot(to[0], to[2]) || 1;
      const right: Vec3 = [to[2] / flat, 0, -to[0] / flat];
      const up: Vec3 = [to[1] * right[2], to[2] * right[0] - to[0] * right[2], -to[1] * right[0]];
      const lamp = new Float32Array(16);
      for (let i = 0; i < 3; i++) lamp.set([right[i] / reach, up[i] / reach, -to[i] / (reach * 2), 0], i * 4);
      lamp.set([-dot(right, center) / reach, -dot(up, center) / reach, dot(to, center) / (reach * 2), 1], 12);

      const hard = solids.filter((s) => (s.opacity ?? 1) >= 1);
      const glass = solids.filter((s) => (s.opacity ?? 1) < 1 && s.opacity! > 0.004);
      const far = (s: Solid) => camera.project(s.at)[2];
      if (glass.length > 1) glass.sort((a, b) => far(b) - far(a));

      gl.bindVertexArray(shape);
      load(hard);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth.program);
      matrix(depth, "uSun", lamp);
      stamp(hard.length);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main.program);
      matrix(main, "uView", camera.matrix);
      matrix(main, "uSun", lamp);
      main.set("uEye", camera.eye);
      main.set("uToSun", to);
      main.set("uAir", f.colors.background.rgb);
      main.set("uDark", isDark(f) ? 1 : 0);
      main.set("uTexel", 1.6 / SHADOW);
      stamp(hard.length);

      gl.enable(gl.BLEND);
      gl.depthMask(false);
      if (floor !== undefined) {
        gl.bindVertexArray(empty);
        gl.useProgram(ground.program);
        matrix(ground, "uView", camera.matrix);
        matrix(ground, "uSun", lamp);
        ground.set("uFloor", [center[0], floor, center[2], reach * 1.4]);
        ground.set("uDepth", shadow);
        ground.set("uTexel", 5 / SHADOW);
        gl.disable(gl.CULL_FACE);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.enable(gl.CULL_FACE);
      }
      if (glass.length) {
        gl.bindVertexArray(shape);
        load(glass);
        gl.useProgram(main.program);
        stamp(glass.length);
      }
      // Depth can only be cleared while it can be written.
      gl.depthMask(true);
    },
    dispose: main.dispose,
  };
}
