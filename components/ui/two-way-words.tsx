"use client";

/**
 * TwoWayWords: one solid sculpture that reads as one word from the front and another from the side. Scrolling walks around it, then lights it so both words fall on the walls at once.
 *
 * Use when: a brand stands on two ideas at once, such as fast and safe or art and code, and the headline should prove it.
 *
 * Usage:
 * ```tsx
 * <TwoWayWords words={["FAST", "SAFE"]} chapters={[{ title: "From here, it's fast." }, { title: "From here, it's safe." }, { title: "It was both all along." }]} />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, fullScreenVertex, mix, type SceneSetup } from "@/lib/scene";
import { isDark } from "@/lib/solids";
import { changes, ease, lean, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type TwoWayWordsProps = {
  /** The word seen from the front and the one seen from the side. Two to seven capitals or digits each; about the same length looks best. */
  words: [string, string];
  /** Three chapters: the first word, the second word, both. */
  chapters: Chapter[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

/** Pixels per letter height in the distance maps, and the empty margin around each word. */
const TALL = 88;
const PAD = 10;

/** One pass of the exact distance transform along a line (Felzenszwalb and Huttenlocher). */
function sweep(f: Float32Array, n: number, at: (i: number) => number, d: Float32Array) {
  const v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
  for (let i = 0; i < n; i++) g[i] = f[at(i)];
  let k = 0;
  z[0] = -1e9;
  z[1] = 1e9;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
    while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = 1e9;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[at(q)] = (q - v[k]) ** 2 + g[v[k]];
  }
}

/** Draws a word and measures how far each pixel is from its edge, in letter heights. Negative is inside. */
function measureWord(word: string, font: string) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const text = word.toUpperCase().replace(/[^\p{L}\p{N} ]/gu, "") || "A";
  const set = () => {
    ctx.font = `800 ${Math.round(TALL * 1.4)}px ${font}`;
    ctx.letterSpacing = "2px";
    ctx.textBaseline = "alphabetic";
  };
  set();
  const box = ctx.measureText(text);
  const high = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent, across = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  const w = Math.ceil((across * TALL) / high) + PAD * 2, h = TALL + PAD * 2;
  Object.assign(ctx.canvas, { width: w, height: h });
  set();
  // Stretched to the full height, so every row of one word has something of the other to stand on.
  ctx.setTransform(TALL / high, 0, 0, TALL / high, PAD + (box.actualBoundingBoxLeft * TALL) / high, PAD + (box.actualBoundingBoxAscent * TALL) / high);
  ctx.fillText(text, 0, 0);
  const ink = ctx.getImageData(0, 0, w, h).data;
  const run = (inside: boolean) => {
    const f = new Float32Array(w * h), d = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const a = ink[i * 4 + 3] / 255, on = inside ? 1 - a : a;
      f[i] = on > 0.99 ? 0 : on < 0.01 ? 1e6 : Math.max(0, 0.5 - on) ** 2;
    }
    for (let x = 0; x < w; x++) sweep(f, h, (y) => y * w + x, d);
    for (let y = 0; y < h; y++) sweep(d, w, (x) => y * w + x, f);
    return f;
  };
  const out = run(false), inn = run(true);
  const data = out.map((v, i) => (Math.sqrt(v) - Math.sqrt(inn[i])) / TALL);
  return { data, w, h, half: (w / 2 - PAD) / TALL };
}

const fragment = `
uniform vec2 uSize, uAt, uHalf; uniform vec4 uMapA, uMapB;
uniform float uDpr, uScale, uFar, uRoom, uDark, uFlat; uniform mat3 uTurn;
uniform vec3 uOne, uTwo, uWall, uInk;
uniform sampler2D uA, uB;
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** Distance to a word's outline, from its map. Outside the map, the way back to it is added. */
float word(sampler2D map, vec4 size, vec2 p) {
  vec2 most = size.xy, q = clamp(p, -most, most);
  return texture(map, vec2(q.x, -q.y) * size.zw + 0.5).r + length(p - q);
}
const float RAISE = 0.95;
float solid(vec3 p) {
  vec2 d = vec2(word(uA, uMapA, p.xy), word(uB, uMapB, vec2(-p.z, p.y))) + 0.014;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.014;
}
float walls() { return max(uHalf.x, uHalf.y) + 0.55; }
float march(vec3 from, vec3 to, float most) {
  float t = 0.03, light = 1.0;
  for (int i = 0; i < 26 && t < most; i++) {
    float d = solid(from + to * t);
    light = min(light, 0.5 + 7.0 * d / t);
    if (light < 0.0) break;
    t += clamp(d, 0.025, 0.3);
  }
  light = clamp(light, 0.0, 1.0);
  return light * light * (3.0 - 2.0 * light);
}
void main() {
  vec2 s = (gl_FragCoord.xy / uDpr - uAt) / uScale;
  vec3 ro = uTurn * vec3(0.0, 0.0, uFar), rd = uTurn * normalize(vec3(s / uFar, -1.0));
  color = vec4(0.0);
  vec3 c = vec3(0.0); float a = 0.0;
  const vec3 SUN = vec3(0.42, 0.78, 0.46);

  // The room: a floor, and two walls that catch one word each.
  float side = walls(), best = 1e5; vec3 n = vec3(0.0);
  float tf = (-0.5 - ro.y) / rd.y, tb = (-side - ro.z) / rd.z, ts = (-side - ro.x) / rd.x;
  if (rd.y < 0.0 && tf > 0.0) { best = tf; n = vec3(0, 1, 0); }
  if (tb > 0.0 && tb < best && rd.z < 0.0) { best = tb; n = vec3(0, 0, 1); }
  if (ts > 0.0 && ts < best && rd.x < 0.0) { best = ts; n = vec3(1, 0, 0); }
  if (best < 1e4) {
    vec3 p = ro + rd * best;
    float fade = smoothstep(side + 1.7, side + 0.2, max(max(p.x, p.z), p.y + side - 1.75));
    float corner = n.y > 0.5 ? min(p.x, p.z) + side : min(p.y + 0.5, (n.z > 0.5 ? p.x : p.z) + side);
    if (n.y > 0.5) {
      float lit = march(p + vec3(0.0, 0.01, 0.0), normalize(SUN), 3.0);
      float near = smoothstep(0.0, 0.22, max(word(uA, uMapA, vec2(p.x, -0.44)), word(uB, uMapB, vec2(-p.z, -0.44))));
      float dark = 1.0 - (0.55 + 0.45 * lit) * (0.62 + 0.38 * near);
      c = mix(uInk, uWall * 0.94, uRoom); a = mix(dark * mix(0.42, 0.8, uDark), 1.0, uRoom * fade);
      c = mix(c, c * (1.0 - dark * mix(0.5, 0.7, uDark)), uRoom);
      a *= smoothstep(side + 1.4, 0.8, length(p.xz) * mix(0.8, 0.0, uRoom) + mix(0.0, 0.8, uRoom));
    } else {
      // A lamp near the floor throws the word up the wall. Its edge softens a touch with distance.
      float d = n.z > 0.5 ? word(uA, uMapA, p.xy - vec2(0.0, RAISE)) : word(uB, uMapB, vec2(-p.z, p.y - RAISE));
      float shadow = smoothstep(0.016, -0.016, d);
      vec2 q = n.z > 0.5 ? (p.xy - vec2(0.0, 0.7)) / vec2(uHalf.x + 0.9, 1.5) : vec2(p.z, p.y - 0.7) / vec2(uHalf.y + 0.9, 1.5);
      float pool = exp(-dot(q, q) * 0.9);
      vec3 lit = uWall * (mix(0.93, 0.8, uDark) + 0.12 * pool) + mix(vec3(0.0), vec3(0.22, 0.19, 0.15), uDark) * pool;
      vec3 deep = mix(n.z > 0.5 ? uOne : uTwo, uInk, 0.25) * mix(0.8, 0.95, uDark);
      c = mix(lit, deep, shadow * uRoom * mix(0.86, 0.95, uDark));
      a = uRoom * fade;
    }
    c *= 1.0 - 0.2 * exp(-corner * 7.0) * uRoom * step(0.0, corner);
  }

  // The sculpture. Skip to the box around it first.
  vec3 most = vec3(uHalf.x, 0.5, uHalf.y) + 0.02, inv = 1.0 / rd, t0 = (-most - ro) * inv, t1 = (most - ro) * inv;
  vec3 lo = min(t0, t1), hi = max(t0, t1);
  float t = max(max(lo.x, lo.y), lo.z), end = min(min(hi.x, hi.y), hi.z), close = 1e3, hit = t;
  if (t < end) {
    for (int i = 0; i < 80 && t < end; i++) {
      float d = solid(ro + rd * t);
      if (d < close) { close = d; hit = t; }
      if (d < 0.0012) break;
      t += max(d, 0.0015);
    }
    float cover = 1.0 - smoothstep(0.001, 0.001 + 1.3 / (uScale * uDpr), close);
    if (cover > 0.0) {
      vec3 p = ro + rd * hit; vec2 e = vec2(1.0, -1.0) * 0.011;
      vec3 m = normalize(e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx) + e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx));
      float sun = max(dot(m, normalize(SUN)), 0.0) * march(p + m * 0.012, normalize(SUN), 2.4);
      float open = clamp(solid(p + m * 0.12) / 0.12, 0.0, 1.0) * 0.55 + 0.45;
      // Faces that spell the first word wear one colour, faces that spell the second the other.
      vec3 dye = mix(uTwo, uOne, smoothstep(0.35, 0.65, abs(m.z) / (abs(m.z) + abs(m.x) + 1e-3)));
      dye = mix(dye, mix(uOne, uTwo, 0.5), smoothstep(0.6, 0.9, abs(m.y)));
      vec3 lit = pow(dye, vec3(2.2)) * (0.62 + 0.62 * sun + 0.12 * m.y) * open;
      vec3 r = reflect(rd, m);
      lit += 0.05 * smoothstep(0.3, 0.9, r.y) + 0.1 * pow(1.0 - max(dot(m, -rd), 0.0), 4.0);
      lit = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
      // Straight on, every piece is lit alike, so the word looks printed.
      lit = mix(lit, abs(rd.z) > 0.7 ? uOne : uTwo, uFlat);
      c = mix(c * a, lit, cover); a = mix(a, 1.0, cover); color = vec4(c, a); return;
    }
  }
  c += (hash(gl_FragCoord.xy) - 0.5) / 180.0;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);
}`;

const sculpture =
  (one: string, two: string) =>
  (story: StoryState): SceneSetup =>
  (canvas, root, redraw) => {
    const made = createProgram(canvas, fullScreenVertex, fragment);
    if (!made) return null;
    const { gl, program, set, dispose } = made;
    const changed = changes();
    let stale = true;
    let gone = false;
    let halves: [number, number] = [1, 1];
    const textures = [gl.createTexture(), gl.createTexture()];
    const carve = () => {
      const probe = root.appendChild(Object.assign(document.createElement("span"), { className: "display", hidden: true }));
      const font = getComputedStyle(probe).fontFamily;
      probe.remove();
      halves = [one, two].map((word, i) => {
        const { data, w, h, half } = measureWord(word, font);
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.uniform1i(gl.getUniformLocation(program, i ? "uB" : "uA"), i);
        set(i ? "uMapB" : "uMapA", [(w / 2 - 1) / TALL, (h / 2 - 1) / TALL, TALL / w, TALL / h]);
        return half;
      }) as [number, number];
      stale = true;
    };
    carve();
    // Cut again once the web font is in.
    document.fonts?.ready.then(() => {
      if (gone) return;
      carve();
      redraw();
    });

    return {
      dispose() {
        gone = true;
        dispose();
      },
      draw(f) {
        if (!changed(f, story) && !stale) return;
        stale = false;
        const p = story.current;
        const space = room(f, story);
        const look = lean(f);
        const round = ease(p, 0.14, 0.52);
        const both = ease(p, 0.66, 0.86);
        // Straight on at both words, and lifted over the jumble in between.
        const over = Math.sin(Math.PI * round);
        const yaw = lerp(round * Math.PI * 0.5, Math.PI * 0.25, both) + look.x * 0.1 * (0.3 + over + both);
        const pitch = lerp(over * 0.5, 0.36, both) + look.y * 0.05 * (over + both);
        const [a, b] = halves;
        const seen = Math.abs(Math.cos(yaw)) * a + Math.abs(Math.sin(yaw)) * b;
        const scale = lerp(Math.min((space.width * 0.44) / seen, space.height * 0.4), Math.min((space.width * 0.5) / (Math.max(a, b) * 1.5 + 0.9), space.height * 0.27), both);
        const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
        const dark = isDark(f);

        gl.viewport(0, 0, canvas.width, canvas.height);
        set("uSize", [f.width, f.height]);
        set("uDpr", canvas.width / f.width);
        set("uAt", [space.x, f.height - space.y - both * scale * 0.05]);
        set("uScale", scale);
        // A long lens where the words must line up, a normal one on the way round.
        set("uFar", lerp(60, 11, clamp(over * 1.4 + both)));
        set("uFlat", 1 - clamp(over * 3 + both * 3));
        set("uRoom", both);
        set("uDark", dark ? 1 : 0);
        set("uHalf", halves);
        gl.uniformMatrix3fv(gl.getUniformLocation(program, "uTurn"), false, [cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]);
        const { accent, foreground, background, surface } = f.colors;
        set("uOne", accent.rgb);
        set("uTwo", dark ? mix(foreground, background, 0.12).rgb : mix(foreground, background, 0.1).rgb);
        set("uWall", dark ? mix(surface, foreground, 0.1).rgb : mix(background, foreground, 0.03).rgb);
        set("uInk", dark ? [0.01, 0.01, 0.015] : foreground.rgb);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };

export function TwoWayWords({ words: [one, two], chapters, as, screens = 5, className }: TwoWayWordsProps) {
  const scene = React.useMemo(() => sculpture(one, two), [one, two]);
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.4, 0.74]}
      screens={screens}
      rest={0.95}
      scene={scene}
      label={`A sculpture that reads ${one} from the front and ${two} from the side`}
      className={className}
    />
  );
}
