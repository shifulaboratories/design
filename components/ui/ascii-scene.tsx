"use client";
/**
 * AsciiScene: a solid 3D object drawn entirely in live characters. Drag it to turn it.
 *
 * Use when: a developer tool, CLI, API or AI product wants a hero with a terminal's character.
 *
 * Usage:
 * ```tsx
 * <AsciiScene shape="knot" characters=" .:-=+*#%@" cell={9} label="A turning knot" />
 * ```
 */
import * as React from "react";
import type { SceneSetup } from "@/lib/scene";
import { ShaderScene, canDrawFloat, createInputs, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type AsciiSceneProps = {
  shape?: "knot" | "rings" | "cube";
  /** From lightest to heaviest. Try your product's name. */
  characters?: string;
  /** Width of a character, in pixels. */
  cell?: number;
  /** Idle turn, in radians per second. */
  spin?: number;
  /** Where the object sits, from 0 to 1 across and down. */
  center?: [x: number, y: number];
  /** What it shows, for screen readers. It is also the name of the area you can drag. */
  label?: string;
  children?: React.ReactNode;
  className?: string;
};

const SHAPES = { knot: 0, rings: 1, cube: 2 };

/** First pass, one pixel per character: how bright each one is, and which way its edge runs. */
const solid = `
uniform vec2 uLook, uCenter, uGrid; uniform float uShape, uCell;
float ring(vec3 p, float r, float w) { return length(vec2(length(p.xz) - r, p.y)) - w; }
float body(vec3 p) {
  if (uShape < 0.5) {
    // A tube that winds three times around while going round twice.
    float r = length(p.xz), a = atan(p.x, p.z) * 1.5;
    vec2 q = turn(a) * vec2(r - 1.02, p.y);
    q.y = abs(q.y) - 0.36;
    return (length(q) - 0.235) * 0.62;
  }
  if (uShape < 1.5) {
    float t = uTime * 0.5;
    vec3 a = p, b = p;
    a.yz *= turn(t);
    b.xy *= turn(1.2 + t * 0.7);
    return min(min(ring(p.xzy, 1.42, 0.1), ring(a, 1.1, 0.1)), min(ring(b, 0.78, 0.1), length(p) - 0.36)) * 0.9;
  }
  // A cube frame around a smaller cube.
  vec3 q = abs(p) - 0.92, w = abs(q + 0.13) - 0.13;
  float frame = min(min(length(max(vec3(q.x, w.y, w.z), 0.0)) + min(max(q.x, max(w.y, w.z)), 0.0),
                        length(max(vec3(w.x, q.y, w.z), 0.0)) + min(max(w.x, max(q.y, w.z)), 0.0)),
                        length(max(vec3(w.x, w.y, q.z), 0.0)) + min(max(w.x, max(w.y, q.z)), 0.0));
  vec3 i = p;
  i.xz *= turn(uTime * 0.9);
  i.xy *= turn(0.7);
  vec3 k = abs(i) - 0.4;
  return min(frame, length(max(k, 0.0)) + min(max(k.x, max(k.y, k.z)), 0.0) - 0.04);
}
vec3 place(vec3 p) { p.yz *= turn(-uLook.y); p.xz *= turn(uLook.x); return p; }
void main() {
  vec2 at = gl_FragCoord.xy * vec2(uCell, uCell * 1.75);
  vec2 v = (at - uSize * vec2(uCenter.x, 1.0 - uCenter.y)) / min(uSize.y, uSize.x);
  vec3 eye = vec3(0, 0, 5.4), ray = normalize(vec3(v, -1.42));
  float far = 3.0, d = 1.0;
  for (int i = 0; i < 80 && d > 0.002 && far < 8.0; i++) far += d = body(place(eye + ray * far));
  color = vec4(0.0);
  if (d < 0.02) {
    vec3 p = eye + ray * far;
    vec2 e = vec2(0.004, 0.0);
    vec3 n = normalize(vec3(body(place(p + e.xyy)) - body(place(p - e.xyy)), body(place(p + e.yxy)) - body(place(p - e.yxy)), body(place(p + e.yyx)) - body(place(p - e.yyx))));
    // The cursor carries a lamp.
    vec3 lamp = mix(vec3(-2.4, 3.0, 3.4), vec3((uPointer - uSize * vec2(uCenter.x, 1.0 - uCenter.y)) / min(uSize.y, uSize.x) * 3.6, 2.6), uOver * 0.8);
    vec3 l = normalize(lamp - p);
    float lit = max(dot(n, l), 0.0), shine = pow(max(dot(n, normalize(l - ray)), 0.0), 30.0);
    // How much the surface shuts out light around this point.
    float open = clamp(body(place(p + n * 0.22)) / 0.14, 0.25, 1.0);
    float bright = (0.12 + lit * 0.78) * open + shine * 0.6;
    float rim = 1.0 - max(dot(n, -ray), 0.0);
    color = vec4(clamp(bright + 0.1, 0.16, 1.0), smoothstep(0.62, 0.9, rim), atan(n.y, n.x), 1.0);
  }
}`;

/** Second pass: a character for every cell. */
const print = `
uniform sampler2D uSolid, uGlyphs; uniform vec2 uGrid; uniform float uCell, uCount;
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, box = vec2(uCell, uCell * 1.75);
  vec2 id = floor(at / box), in_ = fract(at / box);
  vec4 s = texelFetch(uSolid, ivec2(min(id, uGrid - 1.0)), 0);
  // Around the object, a faint field of characters drifts and answers clicks.
  vec2 mid = (id + 0.5) * box;
  float ring = length(mid - uPressAt) - uPress * 420.0;
  float pulse = exp(-ring * ring / 1800.0) * exp(-uPress * 1.3);
  float air = smoothstep(0.58, 0.95, fbm(id * 0.055 + vec2(uTime * 0.05, -uTime * 0.03))) * 0.55;
  float level = mix(air + pulse * 0.7, s.x + pulse * 0.4, s.a);
  // Characters flicker to the next one now and then, as if typed over.
  level += (hash(id + floor(uTime * 5.0 + hash(id) * 9.0)) - 0.5) * 0.09 * step(0.02, level);
  float index = clamp(floor(level * uCount), 0.0, uCount - 1.0);
  // Outlines use strokes that follow the edge: | / - and a backslash.
  if (s.a > 0.5 && s.y > 0.5) index = uCount + mod(floor((s.z + 0.3927) / 0.7854) + 8.0, 4.0);
  // One sharpness for the whole page: picking it per pixel draws faint lines between the cells.
  float glyph = textureLod(uGlyphs, vec2((index + mix(0.03, 0.97, in_.x)) / (uCount + 4.0), mix(0.97, 0.03, in_.y)), max(0.0, log2(40.0 / (uCell * uDpr)) - 0.6)).r;
  float quiet = calm(at);
  vec3 ink = mix(uForeground, uAccent, smoothstep(0.5, 0.85, s.x) * s.a);
  ink = mix(ink, uAccent, max(pulse, s.y * 0.85) * max(s.a, step(0.2, pulse)));
  float strength = mix(0.24 + pulse * 0.6, 0.55 + 0.45 * smoothstep(0.1, 0.45, s.x), s.a);
  vec3 c = mix(uBackground, ink, glyph * strength * (1.0 - quiet * 0.92));
  paint(c);
}`;

/** The characters side by side in one strip, then the four outline strokes. */
function glyphs(gl: WebGL2RenderingContext, characters: string) {
  const list = [...characters, "|", "\\", "-", "/"];
  const w = 40, h = 72;
  const ctx = Object.assign(document.createElement("canvas"), { width: w * list.length, height: h }).getContext("2d")!;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, ctx.canvas.width, h);
  ctx.fillStyle = "white";
  ctx.font = `600 ${h * 0.82}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  list.forEach((c, i) => ctx.fillText(c, (i + 0.5) * w, h * 0.54));
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { texture, count: list.length - 4 };
}

const ascii =
  (shape: keyof typeof SHAPES, characters: string, cell: number, cx: number, cy: number): SceneSetup =>
  (canvas, root) => {
    const first = createPass(canvas, shaderInputs + solid);
    const second = createPass(canvas, shaderInputs + print);
    if (!first || !second || !canDrawFloat(first.gl)) return null;
    const { gl } = first;
    const { texture, count } = glyphs(gl, characters);
    const inputs = createInputs(root);
    let grid: Target | null = null;
    return {
      press: inputs.press,
      draw(f) {
        const cols = Math.ceil(f.width / cell), rows = Math.ceil(f.height / (cell * 1.75));
        if (grid?.width !== cols || grid.height !== rows) {
          if (grid) freeTarget(gl, grid);
          grid = createTarget(gl, cols, rows, "nearest");
        }
        const shared = { ...inputs.read(f), uCell: cell, uGrid: [cols, rows] };
        first.use(grid, { ...shared, uLook: [f.yaw, f.pitch], uCenter: [cx, cy], uShape: SHAPES[shape] });
        first.fill();
        second.use(null, { ...shared, uCount: count }, { uSolid: grid.texture, uGlyphs: texture });
        second.fill();
      },
      dispose() {
        inputs.dispose();
        first.dispose();
      },
    };
  };

export function AsciiScene({
  shape = "knot",
  characters = " .:-=+*#%@",
  cell = 7,
  spin = 0.35,
  center = [0.5, 0.5],
  label = "A 3D shape drawn in text characters",
  children,
  className,
}: AsciiSceneProps) {
  const [cx, cy] = center;
  const setup = React.useMemo(() => ascii(shape, characters, cell, cx, cy), [shape, characters, cell, cx, cy]);
  return (
    <ShaderScene label={label} setup={setup} drag spin={spin} yaw={0.5} pitch={0.75} stillTime={2} className={className}>
      {children}
    </ShaderScene>
  );
}
