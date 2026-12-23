"use client";
/**
 * StitchedText: a needle embroiders the headline onto cloth, stitch by stitch, in thread that catches
 * the light as the cursor moves. Press it to unpick the word and watch it being sewn again.
 *
 * Use when: a maker, fashion, food or craft brand wants a headline that looks made by hand.
 *
 * Usage:
 * ```tsx
 * <StitchedText text="Made by hand" />
 * ```
 */
import * as React from "react";
import { createFitter, distances, LetteringScene, maskOf, sampler, type LetteringSceneProps, type Layout } from "@/lib/lettering";
import { seeded, type SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { cn } from "@/lib/utils";

export type StitchedTextProps = {
  /** One to five short words. */
  text: string;
  thread?: "accent" | "foreground";
  /** Seconds the needle takes for the whole headline. */
  duration?: number;
  /** Weave a cloth behind it. Turn off to sew straight onto the page. */
  cloth?: boolean;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

const TAIL = 26; // pieces in the loose thread between the needle and the cloth

const vertex = `
layout(location = 0) in vec4 aEnds;
layout(location = 1) in vec4 aLook;
uniform vec2 uSize; uniform float uWide, uDone, uShade, uCount, uLoose, uLift;
out vec2 vAt; out vec4 vLook; out float vLong; out vec2 vDir;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, (gl_VertexID >> 1)) * 2.0 - 1.0;
  // aLook: when it is sewn, colour, thickness, seed.
  float sewn = clamp(uDone - aLook.x, 0.0, 1.0);
  vec2 a = aEnds.xy, b = mix(aEnds.xy, aEnds.zw, uLoose > 0.5 ? 1.0 : sewn), d = b - a;
  float len = max(length(d), 0.001), wide = uWide * aLook.z;
  vDir = d / len;
  float grow = uShade > 0.5 ? 1.9 : 1.0;
  vec2 across = vec2(-vDir.y, vDir.x);
  vec2 at = (a + b) * 0.5 + vDir * corner.x * (len * 0.5 + wide * 0.35 * grow) + across * corner.y * wide * 0.5 * grow;
  if (uShade > 0.5) at += vec2(0.7, 1.3) * (1.0 + uLift * 6.0) * uWide * 0.4;
  vAt = vec2(corner.x, corner.y); vLook = aLook; vLong = len / uWide;
  gl_Position = sewn > 0.0 || uLoose > 0.5 ? vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
}`;

const fragment = `
in vec2 vAt, vDir; in vec4 vLook; in float vLong;
uniform float uShade, uLoose, uWide, uLift; uniform vec3 uThread, uTrim; uniform vec2 uSun;
void main() {
  if (uShade > 0.5) {
    float a = (1.0 - smoothstep(0.1, 1.0, abs(vAt.y))) * (1.0 - smoothstep(0.75, 1.0, abs(vAt.x))) * 0.3 * (1.0 - uLift * 0.5);
    color = vec4(0.0, 0.0, 0.0, a);
    return;
  }
  // Round ends, where the thread dives into the cloth.
  float end = max(0.0, abs(vAt.x) - 1.0 + 0.7 / max(vLong, 1.0)) * max(vLong, 1.0) / 0.7;
  float edge = length(vec2(end * (1.0 - uLoose), vAt.y));
  float alpha = smoothstep(1.0, 0.72, edge);
  if (alpha <= 0.0) discard;
  // Two strands twisted together, seen as slanted ridges.
  float twist = sin((vAt.x * vLong * 0.5 + vAt.y * 0.7 + vLook.w * 6.0) * 3.4);
  vec2 across = vec2(-vDir.y, vDir.x);
  float bend = uLoose > 0.5 ? 0.0 : vAt.x * 0.55;
  vec3 n = normalize(vec3(across * (vAt.y * 0.95 + twist * 0.16) + vDir * (bend + twist * 0.14), 0.75));
  vec3 sun = normalize(vec3(uSun.x, uSun.y, 0.8));
  vec3 base = mix(uThread, uTrim, vLook.y);
  base *= 0.92 + 0.16 * fract(vLook.w * 17.3);
  float light = 0.42 + 0.68 * max(dot(n, sun), 0.0);
  // Silky thread shines in a band across its length.
  float along = dot(vec3(vDir, 0.0), normalize(sun + vec3(0, 0, 1))) + bend * 0.9;
  float silk = pow(max(0.0, 1.0 - along * along), 12.0) * smoothstep(1.0, 0.1, abs(vAt.y + 0.15));
  vec3 c = base * light + mix(base, vec3(1.0), 0.6) * silk * 0.34;
  color = vec4(clamp(c, 0.0, 1.0) * alpha, alpha);
}`;

/** The cloth: over and under, with a slight wobble in every yarn, darker where stitches pull it in. */
const weave = `
uniform float uCell; uniform vec3 uSurface; uniform vec2 uSun;
void main() {
  vec2 at = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 q = at / uCell;
  q += (vec2(noise(vec2(floor(q.y) * 3.1, q.x * 0.35)), noise(vec2(floor(q.x) * 5.3, q.y * 0.35 + 9.0))) - 0.5) * 0.28;
  vec2 id = floor(q), f = fract(q) - 0.5;
  bool over = mod(id.x + id.y, 2.0) < 0.5;
  float run = over ? f.x : f.y, side = over ? f.y : f.x;
  float bump = (1.0 - side * side * 3.2) * (1.0 - run * run * 1.6);
  float yarn = hash(over ? vec2(id.y, 3.0) : vec2(id.x, 8.0));
  float light = 0.84 + 0.17 * bump + (yarn - 0.5) * 0.05 - (over ? 0.0 : 0.025) + dot(f, uSun) * 0.05;
  // Folds and a soft pool of light.
  light *= 0.965 + 0.06 * noise(at / 170.0) + 0.02 * dot((at / uSize - 0.5), -uSun);
  vec3 c = uSurface * light;
  if (uDark > 0.5) c += uForeground * bump * 0.035;
  else c = mix(c, uAccent * light, 0.035);
  color = vec4(c, 1.0);
}`;

const needle = `
in vec2 vAt; uniform float uShade; uniform vec2 uSun;
void main() {
  // vAt.x runs from the eye (-1) to the point (1).
  float half_ = mix(0.62, 1.0, smoothstep(-1.0, -0.7, vAt.x)) * smoothstep(1.0, 0.1, vAt.x);
  float inside = half_ - abs(vAt.y);
  float eye = length(vec2((vAt.x + 0.86) * 9.0, vAt.y * 2.6)) - 0.8;
  float a = smoothstep(0.0, 0.25, inside) * smoothstep(-0.1, 0.25, eye);
  if (uShade > 0.5) { color = vec4(0, 0, 0, a * 0.22); return; }
  float r = vAt.y / max(half_, 0.01);
  float v = 0.42 + 0.5 * smoothstep(0.5, -0.35, r) - 0.3 * smoothstep(-0.55, -0.95, r) + 0.5 * exp(-pow((r + 0.35) * 5.0, 2.0));
  color = vec4(vec3(0.95, 0.97, 1.0) * v * a, a);
}`;
const needleVertex = `
uniform vec2 uSize, uAt, uDir; uniform float uLong, uThick; out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec2 p = uAt + uDir * (vAt.x - 1.0) * uLong * 0.5 + vec2(-uDir.y, uDir.x) * vAt.y * uThick;
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}`;

/** Plans the sewing: rows of long satin stitches across each letter, then a border over their ends. */
function plan(layout: Layout, width: number, height: number, gap: number) {
  const random = seeded(5);
  const out: number[] = [];
  for (const letter of layout.letters) {
    const from = letter.x - layout.size * 0.1, to = letter.x + letter.width + layout.size * 0.1;
    const top = letter.y - layout.size, low = letter.y + layout.size * 0.32;
    const mask = maskOf(layout, { x: from, y: top, width: to - from, height: low - top }, 1.5, [letter]);
    const depth = sampler(distances(mask), mask);
    // Fill: slanted rows, each split into stitches that are offset like bricks.
    const slant = letter.index % 2 ? 0.5 : -0.5;
    const dir = [Math.cos(slant), Math.sin(slant)], across = [-dir[1], dir[0]];
    const mid = [(from + to) / 2, (top + low) / 2], reach = Math.hypot(to - from, low - top) / 2;
    const longest = Math.max(12, layout.size * 0.12);
    let row = 0;
    for (let o = -reach; o < reach; o += gap, row++) {
      let open: number | null = null;
      for (let s = -reach; s <= reach; s += 1) {
        const x = mid[0] + across[0] * o + dir[0] * s, y = mid[1] + across[1] * o + dir[1] * s;
        const inside = s < reach && x > 0 && y > 0 && x < width && y < height && depth(x, y) < -gap * 0.9;
        if (inside && open === null) open = s;
        else if (!inside && open !== null) {
          const cuts = [open];
          for (let c = open + longest * (0.25 + ((row * 0.37) % 1) * 0.75); c < s - 4; c += longest) cuts.push(c + (random() - 0.5) * 3);
          cuts.push(s);
          const pieces = cuts.slice(1).map((end, i) => [cuts[i], end]);
          if (row % 2) pieces.reverse().forEach((p) => p.reverse());
          for (const [a, b] of pieces)
            out.push(mid[0] + across[0] * o + dir[0] * a, mid[1] + across[1] * o + dir[1] * a, mid[0] + across[0] * o + dir[0] * b, mid[1] + across[1] * o + dir[1] * b, 0, 0, 1, random());
          open = null;
        }
      }
    }
    // Border: walk each outline and sew short stitches straight across it.
    const seen = new Set<number>();
    const cell = Math.max(2, gap);
    const cols = Math.ceil(width / cell) + 1;
    const nearest = (x: number, y: number): [number, number, number, number] => {
      for (let i = 0; i < 3; i++) {
        const d = depth(x, y), nx = depth(x + 1, y) - depth(x - 1, y), ny = depth(x, y + 1) - depth(x, y - 1), n = Math.hypot(nx, ny) || 1;
        x -= (nx / n) * d;
        y -= (ny / n) * d;
        if (i === 2) return [x, y, nx / n, ny / n];
      }
      return [x, y, 0, 0];
    };
    const band = Math.max(3.2, layout.size * 0.034);
    for (let sy = Math.max(1, top); sy < Math.min(height - 1, low); sy += cell)
      for (let sx = Math.max(1, from); sx < Math.min(width - 1, to); sx += cell) {
        if (Math.abs(depth(sx, sy)) > cell * 0.7) continue;
        let [x, y, nx, ny] = nearest(sx, sy);
        if (seen.has(Math.round(y / cell) * cols + Math.round(x / cell))) continue;
        for (let k = 0; k < 4000; k++) {
          const id = Math.round(y / cell) * cols + Math.round(x / cell);
          if (k > 6 && seen.has(id) && k % 3 === 0) {
            const around = [0, 1, -1].every((o) => seen.has(id + o) || seen.has(id + o * cols));
            if (around) break;
          }
          seen.add(id);
          const wide = band * (0.92 + random() * 0.16);
          const lean = 0.22;
          out.push(x + nx * band * 0.42 - ny * lean, y + ny * band * 0.42 + nx * lean, x - nx * wide - ny * lean * 4, y - ny * wide + nx * lean * 4, 0, 1, 1.02, random());
          const step = gap * 0.8;
          [x, y, nx, ny] = nearest(x - ny * step, y + nx * step);
        }
      }
  }
  const count = out.length / 8;
  for (let i = 0; i < count; i++) out[i * 8 + 4] = i;
  return { data: new Float32Array(out), count };
}

const embroidery =
  (text: string, thread: string, duration: number, cloth: boolean): SceneSetup =>
  (canvas, root) => {
    const sew = createPass(canvas, shaderInputs + fragment, vertex);
    if (!sew) return null;
    const back = createPass(canvas, shaderInputs + weave)!;
    const steel = createPass(canvas, shaderInputs + needle, needleVertex)!;
    const { gl } = sew;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const buffers = [0, 1].map(() => {
      const array = gl.createVertexArray(), buffer = gl.createBuffer();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const i of [0, 1]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
        gl.vertexAttribDivisor(i, 1);
      }
      return { array, buffer };
    });
    const fit = createFitter(root, { weight: 800, tracking: 0.05, fill: [0.84, 0.62], leading: 1.08 });
    const tail = new Float32Array(TAIL * 8);
    let layout: Layout | null = null;
    let sewing = { data: new Float32Array(), count: 0 };
    let gap = 2;
    let done = 0;
    let unpick = false;
    const tip = { x: 0, y: 0, set: false };
    const sun = { x: -0.5, y: -0.6 };

    return {
      press: () => void (unpick = true),
      draw(f) {
        const next = fit(text, f.width, f.height);
        if (next !== layout) {
          const share = sewing.count ? done / sewing.count : 0;
          layout = next;
          gap = Math.max(1.7, layout.size * 0.0165);
          sewing = plan(layout, f.width, f.height, gap);
          done = share * sewing.count;
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0].buffer);
          gl.bufferData(gl.ARRAY_BUFFER, sewing.data, gl.STATIC_DRAW);
        }
        const { count, data } = sewing;
        if (f.still) [done, unpick] = [count, false];
        else if (unpick) {
          done = Math.max(0, done - (count / 0.7) * f.dt);
          unpick = done > 0;
        } else {
          // Slow for the first stitches, so the needle is seen at work, then quick.
          const pace = Math.min(1, 0.12 + (done / count) * 6) * Math.min(1, 0.25 + ((count - done) / count) * 8);
          done = Math.min(count, done + (count / (duration * 0.8)) * pace * f.dt);
        }
        const goalX = f.pointer.over > 0.02 ? (f.pointer.x / f.width - 0.5) * 2.4 : f.still ? -0.5 : Math.sin(f.time * 0.5) * 0.9;
        const goalY = f.pointer.over > 0.02 ? (f.pointer.y / f.height - 0.5) * 2.4 : -0.6;
        const ease = f.dt ? 1 - Math.exp(-f.dt * 5) : 1;
        sun.x += (goalX - sun.x) * ease;
        sun.y += (goalY - sun.y) * ease;

        const { colors } = f;
        const ink = (thread === "accent" ? colors.accent : colors.foreground).rgb;
        const dark = colors.background.rgb[0] + colors.background.rgb[1] + colors.background.rgb[2] < 1.5;
        // The border is the same thread, a shade deeper.
        const trim = ink.map((v) => (dark && thread !== "accent" ? v * 0.72 : v * 0.8 + (dark ? 0.06 : 0)));
        const shared = {
          uSize: [f.width, f.height], uDpr: f.dpr, uTime: f.time, uDark: dark ? 1 : 0, uAccent: colors.accent.rgb, uForeground: colors.foreground.rgb,
          uSun: [sun.x, sun.y],
        };
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (cloth) {
          gl.bindVertexArray(null);
          back.use(null, { ...shared, uSurface: colors.surface.rgb, uCell: Math.max(3.4, layout.size * 0.026) });
          back.fill();
        }
        gl.bindVertexArray(buffers[0].array);
        const look = { ...shared, uThread: ink, uTrim: trim, uWide: gap * 1.55, uDone: done, uLoose: 0, uLift: 0 };
        for (const shade of [1, 0]) {
          sew.use(null, { ...look, uShade: shade });
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(count, Math.ceil(done)));
        }

        if (f.still || done >= count || done <= 0) return void (tip.set = false);
        // The needle hovers at the newest stitch, dipping in and out.
        const i = Math.min(count - 1, Math.floor(done)) * 8;
        const [ax, ay] = [data[i + 2], data[i + 3]];
        const quick = tip.set ? 1 - Math.exp(-f.dt * 16) : 1;
        tip.x += (ax - tip.x) * quick;
        tip.y += (ay - tip.y) * quick;
        tip.set = true;
        const dip = Math.sin(f.time * 17);
        const long = Math.max(64, layout.size * 0.62);
        const lean = -2.45 + dip * 0.1 + Math.sin(f.time * 2) * 0.08;
        const dir = [-Math.cos(lean), -Math.sin(lean)];
        const px = tip.x - dir[0] * (4 + 7 * (dip + 1)), py = tip.y - dir[1] * (4 + 7 * (dip + 1));
        const ex = px - dir[0] * long * 0.93, ey = py - dir[1] * long * 0.93;
        // Loose thread: from the last stitch, out in a slack loop, back through the eye and away.
        const point = (t: number): [number, number] => {
          const u = 1 - t, sway = Math.sin(f.time * 3 + t * 5) * 5;
          const bx = Math.min(f.width - 6, Math.max(tip.x, ex) + long * 0.9), by = Math.max(tip.y, ey) + long * 0.55;
          return [u ** 3 * ax + 3 * u * u * t * bx + 3 * u * t * t * (bx - long * 0.1) + t ** 3 * ex + sway * Math.sin(t * Math.PI),
            u ** 3 * ay + 3 * u * u * t * by + 3 * u * t * t * (ey - long * 0.3) + t ** 3 * ey + sway * Math.sin(t * Math.PI)];
        };
        for (let k = 0; k < TAIL; k++) tail.set([...point(k / TAIL), ...point((k + 1) / TAIL), 0, 0, 1, 0], k * 8);
        gl.bindVertexArray(buffers[1].array);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[1].buffer);
        gl.bufferData(gl.ARRAY_BUFFER, tail, gl.DYNAMIC_DRAW);
        for (const shade of [1, 0]) {
          sew.use(null, { ...look, uShade: shade, uLoose: 1, uLift: 1 });
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TAIL);
        }
        gl.bindVertexArray(null);
        for (const shade of [1, 0]) {
          steel.use(null, { ...shared, uShade: shade, uAt: [px + shade * 6, py + shade * 9], uDir: dir, uLong: long, uThick: Math.max(3, layout.size * 0.026) });
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      },
      dispose: sew.dispose,
    };
  };

export function StitchedText({ text, thread = "accent", duration = 6, cloth = true, as, className }: StitchedTextProps) {
  const setup = React.useMemo(() => embroidery(text, thread, duration, cloth), [text, thread, duration, cloth]);
  return <LetteringScene text={text} as={as} setup={setup} className={cn(cloth && "border border-border", className)} />;
}
