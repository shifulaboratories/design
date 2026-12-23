"use client";
/**
 * ShatteredGlass: a headline printed on a pane of glass that breaks where you click, hangs in the air, then puts itself back together.
 *
 * Use when: a launch, rebrand or security product needs one dramatic first moment.
 *
 * Usage:
 * ```tsx
 * <ShatteredGlass text={"Break\nthe pattern"} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, seeded, type SceneSetup } from "@/lib/scene";

export type ShatteredGlassProps = {
  /** The headline on the glass. A line break starts a new line. */
  text: string;
  as?: "h1" | "h2" | "h3";
  /** Breaks once by itself, this many seconds after coming on screen. Set to null to wait for a click. */
  breakAfter?: number | null;
  /** Seconds the pieces hang in the air before they fly back. */
  hold?: number;
  /** About how many pieces it breaks into. */
  pieces?: number;
  /** A ref from 0 (whole) to 1 (blown apart). Set it as the page scrolls to tie the break to scrolling. */
  progress?: React.RefObject<number>;
  /** Lays the glass exactly over this element, such as a screen, so pieces can fly past its edges. By default it hangs in the middle. */
  pane?: React.RefObject<HTMLElement | null>;
  className?: string;
};

type Vec = [number, number];
type Shard = {
  first: number;
  count: number;
  x: number;
  y: number;
  /** How far and which way it flies, and the axis and angle it turns. */
  fly: [number, number, number];
  axis: [number, number, number];
  spin: number;
  delay: number;
};

const THICK = 0.045;

const vertex = `
layout(location=0) in vec3 aAt; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aRim;
uniform vec2 uCentre, uPane; uniform vec3 uMove, uLens; uniform mat3 uSpin, uTilt; uniform float uAspect;
out vec2 vUv; out vec3 vNormal, vAt; out vec2 vRim;
void main() {
  vec3 p = uSpin * aAt + vec3(uCentre, 0.0) + uMove;
  p = uTilt * p;
  vNormal = uTilt * uSpin * aNormal;
  vUv = (aAt.xy + uCentre) / uPane * 0.5 + 0.5;
  vRim = aRim; vAt = p;
  float depth = uLens.x - p.z;
  gl_Position = vec4(p.x * uLens.y / uAspect, p.y * uLens.y, (depth - 1.0) * 0.1 * depth, depth);
}`;
const fragment = `
uniform sampler2D uText; uniform vec3 uGlass, uTint, uLight; uniform vec2 uCrack; uniform vec3 uLens;
in vec2 vUv, vRim; in vec3 vNormal, vAt; out vec4 color;
/** A made-up studio: a big window, a strip light and a warm floor. */
vec3 room(vec3 d) {
  float window = smoothstep(0.12, 0.2, d.x + 0.55) * smoothstep(0.12, 0.2, 0.25 - d.x) * smoothstep(0.1, 0.25, d.y) * smoothstep(0.95, 0.7, d.y);
  float strip = smoothstep(0.05, 0.0, abs(d.x - d.y * 0.4 - 0.62) - 0.05) * smoothstep(-0.6, 0.0, d.y);
  return uLight * (window * 0.95 + strip * 0.8) + uTint * smoothstep(0.2, -0.9, d.y) * 0.7 + uGlass * 0.16;
}
void main() {
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vec3(0.0, 0.0, uLens.x) - vAt);
  bool side = vRim.x < 0.0;
  if (dot(n, eye) < 0.0) n = -n;
  float facing = max(dot(n, eye), 0.0);
  vec3 r = reflect(-eye, n);
  float mirror = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
  vec3 c = room(r);
  if (side) {
    // The broken edge catches the most light.
    vec3 e = mix(uTint, uLight, 0.35 + 0.65 * clamp(room(refract(-eye, n, 0.7)).g * 1.4, 0.0, 1.0));
    float a = 0.85 * uCrack.y;
    color = vec4(e * a, a);
    return;
  }
  float glass = 0.1 + mirror * 0.75;
  vec4 body = vec4(uGlass * 0.1 + c * (mirror + 0.13), glass);
  // Pieces shine along their rim, and faint cracks show while they are in place.
  float rim = 1.0 - smoothstep(0.0, 0.022, vRim.x);
  body += vec4(mix(uTint, uLight, 0.7), 0.8) * rim * uCrack.x;
  vec4 ink = texture(uText, vec2(vUv.x, 1.0 - vUv.y));
  ink.rgb *= 0.92 + 0.3 * c;
  color = ink + body * (1.0 - ink.a * 0.86);
}`;

/** The part of a polygon nearer to `a` than to `b`. */
function nearer(polygon: Vec[], a: Vec, b: Vec): Vec[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const nx = b[0] - a[0], ny = b[1] - a[1];
  const side = ([x, y]: Vec) => (x - mx) * nx + (y - my) * ny;
  return polygon.flatMap((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const s = side(p), e = side(q);
    const out: Vec[] = s <= 0 ? [p] : [];
    if (s <= 0 !== e <= 0) out.push([p[0] + ((q[0] - p[0]) * s) / (s - e), p[1] + ((q[1] - p[1]) * s) / (s - e)]);
    return out;
  });
}

/** Breaks a pane of half size w × h from one point: small splinters there, big plates further out. */
function crack(w: number, h: number, hit: Vec, pieces: number, seed: number) {
  const random = seeded(seed);
  const sites: Vec[] = [];
  const spokes = Math.max(7, Math.round(Math.sqrt(pieces) * 1.25));
  for (let ring = 0; sites.length < pieces * 3 && ring < 14; ring++) {
    const r = 0.07 * 1.52 ** ring;
    for (let i = 0; i < spokes; i++) {
      const a = ((i + (ring % 2) * 0.5 + (random() - 0.5) * 0.55) / spokes) * Math.PI * 2;
      const far = r * (0.75 + random() * 0.5);
      const at: Vec = [hit[0] + Math.cos(a) * far, hit[1] + Math.sin(a) * far];
      if (Math.abs(at[0]) < w * 1.02 && Math.abs(at[1]) < h * 1.02) sites.push(at);
    }
  }
  const data: number[] = [];
  const shards: Shard[] = [];
  for (const site of sites) {
    let cell: Vec[] = [[-w, -h], [w, -h], [w, h], [-w, h]];
    for (const other of sites) if (other !== site && cell.length) cell = nearer(cell, site, other);
    if (cell.length < 3) continue;
    const x = cell.reduce((sum, p) => sum + p[0], 0) / cell.length;
    const y = cell.reduce((sum, p) => sum + p[1], 0) / cell.length;
    const points = cell.map(([px, py]): Vec => [px - x, py - y]);
    const first = data.length / 8;
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const nx = (q[1] - p[1]) / length, ny = -(q[0] - p[0]) / length;
      const inward = Math.abs(p[0] * nx + p[1] * ny);
      const t = THICK / 2;
      // Side first, then the back and front. The middle of a face is `inward` away from this edge.
      const wall = [[p, t], [p, -t], [q, -t], [p, t], [q, -t], [q, t]] as const;
      for (const [at, z] of wall) data.push(at[0], at[1], z, nx, ny, 0, -1, 0);
      for (const z of [-t, t])
        for (const [at, rim] of [[[0, 0], inward], [p, 0], [q, 0]] as [Vec, number][]) data.push(at[0], at[1], z, 0, 0, Math.sign(z), rim, 0);
    });
    const dx = x - hit[0], dy = y - hit[1];
    const far = Math.hypot(dx, dy);
    const force = 1 / (0.5 + far * 0.9);
    const spinAxis: [number, number, number] = [-dy / (far || 1) + (random() - 0.5) * 0.9, dx / (far || 1) + (random() - 0.5) * 0.9, (random() - 0.5) * 0.8];
    const size = Math.hypot(...spinAxis) || 1;
    shards.push({
      first,
      count: data.length / 8 - first,
      x,
      y,
      fly: [(dx * 0.62 + (random() - 0.5) * 0.35) * (0.6 + force * 0.55), (dy * 0.62 + (random() - 0.5) * 0.35) * (0.6 + force * 0.55), (0.35 + random() * 1.35) * force * 1.15 - 0.25 * far * random()],
      axis: spinAxis.map((v) => v / size) as [number, number, number],
      spin: (0.5 + random() * 1.5) * (0.5 + force * 0.75),
      delay: Math.min(0.16, far * 0.05),
    });
  }
  return { data: new Float32Array(data), shards };
}

/** A 3 × 3 turn around an axis, column by column. */
function turnMatrix([x, y, z]: readonly number[], a: number) {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c];
}

const glass = (text: string, breakAfter: number | null, hold: number, pieces: number, progress?: React.RefObject<number>, pane?: React.RefObject<HTMLElement | null>): SceneSetup => (canvas, root) => {
  const made = createProgram(canvas, vertex, fragment);
  if (!made) return null;
  const { gl, program, set, dispose } = made;
  const matrix = (name: string) => gl.getUniformLocation(program, name);
  const uSpin = matrix("uSpin"), uTilt = matrix("uTilt");

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  ([[0, 3, 0], [1, 3, 12], [2, 2, 24]] as const).forEach(([at, size, offset]) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, offset);
  });
  const texture = gl.createTexture();
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const FAR = 6, ZOOM = 2.35;
  let halfW = 0, halfH = 0;
  /** The middle of the pane. */
  let centre: Vec = [0, 0];
  let shards: Shard[] = [];
  let label = "";
  let clock = 0;
  let broken = -1;
  let breaks = 0;
  let auto = breakAfter !== null;
  let aim: Vec | null = null;
  let tilt = { x: 0, y: 0 };

  const shatter = (at: Vec) => {
    const cut = crack(halfW, halfH, at, pieces, 7 + breaks++);
    shards = cut.shards;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, cut.data, gl.STATIC_DRAW);
  };

  const print = (font: string, ink: string, width: number, height: number) => {
    const sheet = document.createElement("canvas");
    sheet.width = Math.min(2048, Math.round(width));
    sheet.height = Math.round((sheet.width * height) / width);
    const pen = sheet.getContext("2d")!;
    const lines = text.split("\n");
    pen.font = `100px ${font}`;
    const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
    const size = Math.min(((sheet.width * 0.84) / widest) * 100, (sheet.height * 0.78) / lines.length);
    pen.font = `${size}px ${font}`;
    const type = getComputedStyle(root);
    pen.font = `${type.getPropertyValue("--display-weight") || 600} ${size}px ${type.getPropertyValue("--display-font") || font}`;
    pen.fillStyle = ink;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    lines.forEach((line, i) => pen.fillText(line, sheet.width / 2, sheet.height / 2 + (i - (lines.length - 1) / 2) * size * 0.98 + size * 0.03, sheet.width * 0.92));
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  const point = (event: PointerEvent) => {
    const box = root.getBoundingClientRect();
    const k = FAR / ZOOM;
    aim = [((event.clientX - box.left) / box.width * 2 - 1) * k * (box.width / box.height) - centre[0], (1 - ((event.clientY - box.top) / box.height) * 2) * k - centre[1]];
  };
  root.addEventListener("pointerdown", point);

  /** How far apart the pieces are, 0 to 1, a while after the break: a burst, a slow drift, then home. */
  const spread = (t: number) => {
    if (t <= 0) return 0;
    const burst = 1 - Math.exp(-t * 5.2);
    const drift = 1 + Math.min(t, hold + 0.6) * 0.075;
    const back = Math.min(1, Math.max(0, (t - hold - 0.6) / 1.25));
    return burst * drift * (1 - back * back * (3 - 2 * back)) ** 1.6;
  };

  return {
    draw(f) {
      const aspect = f.width / f.height;
      const k = FAR / ZOOM;
      let w = k * aspect * 0.9, h = k * 0.8;
      if (pane?.current) {
        const a = root.getBoundingClientRect(), b = pane.current.getBoundingClientRect();
        // Its size before any transform, so nothing is cut again while the element moves into place.
        w = (pane.current.offsetWidth / f.height) * k;
        h = (pane.current.offsetHeight / f.height) * k;
        centre = [(((b.left - a.left) * 2 + b.width) / f.height - aspect) * k, (1 - ((b.top - a.top) * 2 + b.height) / f.height) * k];
      }
      if (Math.abs(w - halfW) + Math.abs(h - halfH) > 0.01) {
        halfW = w;
        halfH = h;
        shatter([w * 0.3, h * 0.12]);
      }
      const { foreground, surface, accent, background } = f.colors;
      const wide = (w / k / 2) * f.height * f.dpr, high = (h / k / 2) * f.height * f.dpr;
      const wanted = [f.font, foreground.css, Math.round(wide), Math.round(high), document.fonts.status].join();
      if (label !== wanted) {
        label = wanted;
        print(f.font, foreground.css, wide, high);
      }

      clock += f.dt;
      if (auto && !f.still && clock > breakAfter!) {
        auto = false;
        broken = clock;
      }
      const since = broken < 0 ? 0 : clock - broken;
      if (broken >= 0 && since > hold + 2.4) broken = -1;

      const over = f.still ? 0 : f.pointer.over;
      const goal = { x: (f.pointer.y / f.height - 0.5) * 0.3 * over, y: (f.pointer.x / f.width - 0.5) * 0.42 * over };
      tilt = { x: goal.x + (f.still ? 0.05 : Math.sin(clock * 0.7) * 0.03), y: goal.y + (f.still ? -0.16 : Math.cos(clock * 0.5) * 0.07) };
      // A pane that sits in something doesn't sway.
      if (pane) tilt = { x: 0, y: 0 };
      const a = turnMatrix([1, 0, 0], tilt.x), b = turnMatrix([0, 1, 0], tilt.y);
      const both = [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]));
      gl.uniformMatrix3fv(uTilt, false, both);

      const [r, g, bl] = background.rgb;
      const dark = r * 0.3 + g * 0.6 + bl * 0.1 < 0.4;
      set("uGlass", dark ? surface.rgb.map((v) => v + 0.12) : foreground.rgb.map((v) => 0.55 + v * 0.35));
      set("uTint", accent.rgb);
      set("uLight", dark ? [0.92, 0.95, 1] : [1, 1, 1]);
      set("uPane", [halfW, halfH]);
      set("uLens", [FAR, ZOOM, 0]);
      set("uAspect", aspect);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const blown = f.still ? 0 : (progress?.current ?? 0);
      const posed = shards.map((s) => {
        // The still picture is just cracked: the pieces have barely moved.
        const away = f.still ? 0.075 : Math.max(spread(since - s.delay), blown * 3.4);
        const falling = f.still ? 0 : -0.045 * Math.min(since, hold + 0.6) ** 2 * Math.min(1, away) - blown * blown * 0.9;
        return { s, away, move: [s.fly[0] * away, s.fly[1] * away + falling, s.fly[2] * away] as const };
      });
      // Glass is see-through, so the pieces are drawn from the back to the front.
      posed.sort((p, q) => p.move[2] - q.move[2]);
      const apart = f.still ? 0.8 : Math.min(1, Math.max(spread(since), blown) * 6);
      for (const { s, away, move } of posed) {
        gl.uniformMatrix3fv(uSpin, false, turnMatrix(s.axis, s.spin * away * 1.5));
        set("uCentre", [s.x, s.y]);
        set("uMove", [move[0] + centre[0], move[1] + centre[1], move[2]]);
        set("uCrack", [0.05 + apart * 0.6, Math.max(0.02, Math.min(1, away * 8))]);
        gl.drawArrays(gl.TRIANGLES, s.first, s.count);
      }
    },
    press() {
      if (broken >= 0) return;
      auto = false;
      // Undo the tilt well enough to break where the pointer is; Enter breaks it off centre.
      const at = aim ?? [halfW * -0.25, halfH * 0.1];
      aim = null;
      shatter([Math.max(-halfW * 0.96, Math.min(halfW * 0.96, at[0])), Math.max(-halfH * 0.94, Math.min(halfH * 0.94, at[1]))]);
      broken = clock;
    },
    dispose() {
      root.removeEventListener("pointerdown", point);
      dispose();
    },
  };
};

export function ShatteredGlass({ text, as: Heading = "h2", breakAfter = 1.2, hold = 1.5, pieces = 80, progress, pane, className }: ShatteredGlassProps) {
  const setup = React.useMemo(() => glass(text, breakAfter, hold, pieces, progress, pane), [text, breakAfter, hold, pieces, progress, pane]);
  return (
    <div className={cn("@container relative isolate w-full overflow-hidden", className)}>
      {/* Colour behind the glass, so there is something to see through it. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(38%_52%_at_72%_64%,color-mix(in_oklab,var(--accent)_55%,transparent),transparent_70%),radial-gradient(34%_46%_at_24%_30%,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_70%)]" />
      <Heading className="sr-only">{text.replaceAll("\n", " ")}</Heading>
      <Scene
        label="Pane of glass. Press Enter to break it."
        setup={setup}
        drag
        maxPitch={0}
        fallback={<div className="display grid size-full place-items-center text-center text-(length:--type-hero) whitespace-pre-line">{text}</div>}
        className="h-[clamp(22rem,60cqi,38rem)] w-full cursor-pointer rounded-none! active:cursor-pointer"
      />
    </div>
  );
}
