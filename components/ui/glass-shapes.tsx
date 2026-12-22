"use client";
/**
 * GlassShapes: solid glass shapes floating over a headline, bending the letters behind them. One follows the cursor.
 *
 * Use when: a hero or section headline should feel tactile without a photo or video.
 *
 * Usage:
 * ```tsx
 * <GlassShapes text={"Clear work,\nclearly shown"} shapes={["ring", "orb", "cube"]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, fullScreenVertex, rotate, type SceneFrame, type SceneSetup } from "@/lib/scene";

export type GlassShape = "ring" | "orb" | "cube" | "pill";

export type GlassShapesProps = {
  /** The headline behind the glass. A line break starts a new line. */
  text: string;
  /** Up to four shapes. The first one follows the cursor. */
  shapes?: GlassShape[];
  /** Heading level for the text. */
  as?: "h1" | "h2" | "h3" | "p";
  /** How much the glass splits light into colours, 0 to 1. */
  dispersion?: number;
  className?: string;
};

const kinds: GlassShape[] = ["ring", "orb", "cube", "pill"];
const MAX = 4;

const fragment = `
uniform vec2 uView; uniform float uDpr, uDark, uSplit, uCount;
uniform vec3 uPaper, uAccent;
uniform vec4 uShape[${MAX}]; uniform float uKind[${MAX}]; uniform mat3 uTurn[${MAX}];
uniform sampler2D uText;
out vec4 color;

float solid(vec3 p, float kind) {
  if (kind < 0.5) { vec2 q = vec2(length(p.xy) - 0.66, p.z); return length(q) - 0.27; }
  if (kind < 1.5) return length(p) - 0.8;
  if (kind < 2.5) { vec3 q = abs(p) - 0.36; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.26; }
  p.x -= clamp(p.x, -0.5, 0.5); return length(p) - 0.38;
}
float map(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    vec4 s = uShape[i];
    d = min(d, solid((p - s.xyz) * uTurn[i] / s.w, uKind[i]) * s.w);
  }
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
/** Blur picks a smaller copy of the text, which keeps bent letters from looking jagged. */
vec4 textAt(vec2 p, float blur) {
  vec2 uv = p * min(uView.x, uView.y) * 0.5 / uView + 0.5;
  return textureLod(uText, vec2(uv.x, 1.0 - uv.y), blur);
}
float studio(vec3 r) {
  float window = smoothstep(0.42, 0.34, abs(r.x + 0.45)) * smoothstep(0.34, 0.26, abs(r.y - 0.55)) * step(0.0, r.z);
  float strip = smoothstep(0.1, 0.0, abs(r.x - 0.75)) * smoothstep(-0.7, 0.4, r.y);
  return window * 0.95 + strip * 0.55 + smoothstep(0.2, 1.0, r.y) * 0.3;
}
/** Light leaving the glass towards the text, for one colour. */
vec3 leave(vec3 dir, vec3 n, float index) {
  vec3 r = refract(dir, n, index);
  // Past the critical angle light would bounce around inside; carrying straight on looks calmer.
  return dot(r, r) < 0.01 ? dir : r;
}
void main() {
  vec2 uv = (gl_FragCoord.xy / uDpr - uView * 0.5) / min(uView.x, uView.y) * 2.0;
  vec4 page = textAt(uv, 0.0);

  // Most pixels miss every shape: skip them.
  float reach = 1e3, shade = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    vec4 s = uShape[i];
    reach = min(reach, length(uv - s.xy) - s.w * 1.02);
    vec2 q = (uv - s.xy - vec2(0.05, -0.2) * s.w) / s.w;
    shade = max(shade, exp(-dot(q, q) * 2.4));
  }
  float dim = shade * mix(0.12, 0.3, uDark);
  page = vec4(page.rgb * (1.0 - dim), page.a + (1.0 - page.a) * dim);
  if (reach > 0.0) { color = page; return; }

  vec3 dir = vec3(0.0, 0.0, -1.0), ro = vec3(uv, 1.6);
  float t = 0.0, nearest = 1e3, at = 0.0;
  for (int i = 0; i < 64; i++) {
    float d = map(ro + dir * t);
    if (d < nearest) { nearest = d; at = t; }
    if (d < 0.0008 || t > 3.0) break;
    t += d;
  }
  float pixel = 2.0 / (min(uView.x, uView.y) * uDpr);
  float cover = 1.0 - smoothstep(0.0008, pixel * 1.5, nearest);
  if (cover <= 0.0) { color = page; return; }

  vec3 p = ro + dir * at, n = normalAt(p);
  float fresnel = pow(1.0 - max(dot(n, -dir), 0.0), 3.0);
  vec3 inside = refract(dir, n, 1.0 / 1.42), q = p - n * 0.03;
  float path = 0.0;
  for (int i = 0; i < 48; i++) {
    float d = -map(q + inside * path);
    if (d < 0.001 && i > 1) break;
    path += max(d, 0.006);
  }
  q += inside * path;
  vec3 m = -normalAt(q);

  vec3 seen;
  float fall = max(q.z + 1.1, 0.05);
  for (int c = 0; c < 3; c++) {
    vec3 o = leave(inside, m, 1.42 + (float(c) - 1.0) * 0.03 * uSplit);
    vec2 hit = q.xy + o.xy / max(-o.z, 0.25) * fall * 0.75;
    vec4 s = textAt(hit, 1.0 + fresnel * 3.0);
    seen[c] = mix(uPaper[c], s.a > 0.0 ? s[c] / s.a : 0.0, s.a);
  }
  // The rim bends light too far to show letters, so it clears to plain glass.
  seen = mix(seen, uPaper, smoothstep(0.12, 0.42, fresnel));
  // Glass darkens or lightens at the rim and picks up the accent where it is thick.
  float thick = 1.0 - exp(-path * 0.55);
  vec3 c = mix(seen, seen * mix(vec3(1.0), uAccent, 0.35), thick * mix(0.35, 0.5, uDark));
  c *= 1.0 - fresnel * mix(0.28, 0.0, uDark);
  c += mix(uAccent, vec3(1.0), 0.6) * fresnel * mix(0.06, 0.32, uDark);
  c += studio(reflect(dir, n)) * (0.1 + fresnel * 0.75);
  c += studio(reflect(inside, m)) * 0.07;
  c = clamp(c, 0.0, 1.0);
  color = vec4(c, 1.0) * cover + page * (1.0 - cover);
}`;

/** The headline as a picture for the glass to bend. */
function drawText(ctx: CanvasRenderingContext2D, lines: string[], f: SceneFrame, style: { family: string; weight: string; tracking: number }) {
  const { width: w, height: h } = Object.assign(ctx.canvas, { width: Math.round(f.width * f.dpr), height: Math.round(f.height * f.dpr) });
  ctx.scale(w / f.width, h / f.height);
  let size = Math.min(f.height / (lines.length * 1.05 + 0.9), 132);
  const font = () => {
    ctx.font = `${style.weight} ${size}px ${style.family}`;
    ctx.letterSpacing = `${style.tracking * size}px`;
  };
  font();
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  size *= Math.min(1, (f.width * 0.88) / widest);
  font();
  ctx.fillStyle = f.colors.foreground.css;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, f.width / 2, f.height / 2 + (i - (lines.length - 1) / 2) * size * 1.04));
}

/** Where each shape rests, as a share of the space around the middle. */
const homes = [[0.3, 0.16, 0.5], [-0.6, 0.3, 0.4], [0.7, -0.4, 0.38], [-0.28, -0.5, 0.36]];

const glass =
  (text: string, shapes: GlassShape[], dispersion: number): SceneSetup =>
  (canvas, root) => {
    const p = createProgram(canvas, fullScreenVertex, fragment);
    const ctx = document.createElement("canvas").getContext("2d");
    if (!p || !ctx) return null;
    const { gl, set, program } = p;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const uShape = at("uShape"), uKind = at("uKind"), uTurn = at("uTurn");
    let colors: unknown;
    let drawn = "";

    return {
      draw(f) {
        const size = `${canvas.width}x${canvas.height}`;
        if (f.colors !== colors || size !== drawn) {
          const s = getComputedStyle(root.querySelector("[data-glass-text]") ?? root);
          drawText(ctx, text.split("\n"), f, { family: s.fontFamily, weight: s.fontWeight, tracking: (parseFloat(s.letterSpacing) || 0) / parseFloat(s.fontSize) });
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
          gl.generateMipmap(gl.TEXTURE_2D);
          colors = f.colors;
          drawn = size;
        }
        const unit = Math.min(f.width, f.height);
        // On wide screens the shapes stay near the words.
        const [ax, ay] = [Math.min(1.7, f.width / unit), f.height / unit];
        const places: number[] = [];
        const turns: number[] = [];
        const over = f.still ? 0 : f.pointer.over;
        const px = ((f.pointer.x - f.width / 2) / unit) * 2;
        const py = ((f.height / 2 - f.pointer.y) / unit) * 2;
        shapes.forEach((_, i) => {
          const [hx, hy, s] = homes[i];
          const t = f.time * 0.5 + i * 1.9;
          let x = hx * ax + Math.sin(t * 0.8) * 0.06;
          let y = hy * ay + Math.cos(t) * 0.07;
          if (i === 0) {
            x += (px - x) * over;
            y += (py - y) * over;
          } else {
            // The rest lean away from the cursor.
            x -= px * 0.05 * over;
            y -= py * 0.05 * over;
          }
          // Shapes sit at different depths but never touch: each keeps its own lane.
          places.push(x, y, 0.1 - i * 0.02, s * Math.min(1.25, 0.75 + ax * 0.25));
          const yaw = t * 0.7 + (i === 0 ? px * 0.6 * over : 0);
          const pitch = 0.5 + Math.sin(t * 0.6) * 0.5 - (i === 0 ? py * 0.6 * over : 0);
          turns.push(...rotate(1, 0, 0, yaw, pitch), ...rotate(0, 1, 0, yaw, pitch), ...rotate(0, 0, 1, yaw, pitch));
        });
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform4fv(uShape, places);
        gl.uniform1fv(uKind, shapes.map((s) => kinds.indexOf(s)));
        gl.uniformMatrix3fv(uTurn, false, turns);
        const [r, g, b] = f.colors.background.rgb;
        set("uCount", shapes.length);
        set("uView", [f.width, f.height]);
        set("uDpr", canvas.width / f.width);
        set("uDark", r + g + b < 1.2 ? 1 : 0);
        set("uSplit", dispersion);
        set("uPaper", f.colors.background.rgb);
        set("uAccent", f.colors.accent.rgb);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: p.dispose,
    };
  };

export function GlassShapes({ text, shapes = ["ring", "orb", "cube"], as: Tag = "h2", dispersion = 0.6, className }: GlassShapesProps) {
  const list = shapes.slice(0, MAX).join();
  const setup = React.useMemo(() => glass(text, list.split(",").filter(Boolean) as GlassShape[], dispersion), [text, list, dispersion]);
  return (
    <Scene
      setup={setup}
      maxDpr={1.5}
      fallback={<p className="display grid size-full place-items-center text-center text-5xl whitespace-pre-line text-foreground">{text}</p>}
      className={cn("h-[26rem] w-full bg-background", className)}
    >
      {/* The real heading, for screen readers and search. The canvas draws the one you see. */}
      <Tag data-glass-text className="display sr-only">{text}</Tag>
    </Scene>
  );
}
