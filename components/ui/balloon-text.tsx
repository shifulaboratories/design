"use client";
/**
 * BalloonText: a headline made of foil balloons. The letters inflate one by one, bob on the air, and
 * swing away from the cursor. Press one and it lets its air out, then fills up again.
 *
 * Use when: a launch, birthday, sale or party page needs one to four words that feel like a celebration.
 *
 * Usage:
 * ```tsx
 * <BalloonText text="We're live" foil="party" />
 * ```
 */
import * as React from "react";
import { createFitter, distances, fieldTexture, LetteringScene, maskOf, springStep, type LetteringSceneProps, type Layout } from "@/lib/lettering";
import type { SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";

export type BalloonTextProps = {
  /** One to four short words. Changing it inflates the new letters. */
  text: string;
  /** Accent is the theme's colour, party gives each letter its own, silver is plain foil. */
  foil?: "accent" | "party" | "silver";
  /** How full the balloons get, 0.4 to 1.2. */
  air?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

const MARGIN = 0.22; // room around each letter for its shadow, in ems

const vertex = `
uniform vec2 uSize, uAt, uTile, uMove; uniform float uRot, uScale;
out vec2 vUv;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vUv = corner;
  vec2 p = (corner - 0.5) * uTile * uScale;
  float c = cos(uRot), s = sin(uRot);
  p = mat2(c, s, -s, c) * p + uAt + uMove;
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}`;

const fragment = `
in vec2 vUv;
uniform sampler2D uShape; uniform vec2 uTile, uLean; uniform float uEm, uAir, uShade, uSeed, uSilver, uTurn, uRot;
/** A photo studio: a big soft window above, a strip light on each side, a warm floor. */
float studio(vec3 r) {
  float v = mix(0.24, 0.46, smoothstep(-0.9, 0.5, r.y));
  v += 0.95 * smoothstep(0.34, 0.5, r.y) * smoothstep(0.62, 0.42, abs(r.x + 0.12)) * smoothstep(0.98, 0.86, r.y);
  v += 0.5 * smoothstep(0.13, 0.04, abs(r.x - 0.78)) * smoothstep(-0.6, -0.1, r.y);
  v += 0.28 * smoothstep(0.1, 0.02, abs(r.x + 0.86)) * smoothstep(-0.7, 0.0, r.y);
  v -= 0.14 * smoothstep(0.28, 0.0, abs(r.y + 0.12));
  return v;
}
void main() {
  vec4 s = texture(uShape, vUv);
  float d = s.a, px = uEm / 120.0;
  if (uShade > 0.5) {
    float a = smoothstep(0.17, -0.1, d) * (uDark > 0.5 ? 0.5 : 0.2) * (0.35 + 0.65 * uAir);
    color = vec4(0.0, 0.0, 0.0, a * a * 1.6);
    return;
  }
  vec2 texel = 1.0 / vec2(textureSize(uShape, 0));
  vec2 away = vec2(texture(uShape, vUv + vec2(texel.x, 0)).a - texture(uShape, vUv - vec2(texel.x, 0)).a,
                   texture(uShape, vUv + vec2(0, texel.y)).a - texture(uShape, vUv - vec2(0, texel.y)).a) + 1e-5;
  away = normalize(away);
  float alpha = smoothstep(0.75, -0.75, d * uEm * uDpr);
  if (alpha <= 0.0) discard;
  vec2 em = vUv * uTile / uEm;
  // The film stretched between the edges: round over the lip, broad and tight in the middle.
  float rise = sqrt(max(2.0 * s.r, 1e-6));
  vec2 slope = s.gb / max(rise, 0.012) * uAir;
  // Foil can't stretch, so it puckers where it is sealed. Each crease runs straight in from the edge.
  vec2 foot = em - away * d;
  float near = exp(d * mix(9.0, 24.0, uAir));
  float e = 0.004; vec2 along = vec2(-away.y, away.x);
  float crease = noise((foot + along * e) * 46.0 + uSeed) - noise((foot - along * e) * 46.0 + uSeed);
  crease += 0.6 * (noise((foot + along * e) * 21.0 - uSeed) - noise((foot - along * e) * 21.0 - uSeed));
  slope += along * crease * near * mix(1.6, 1.15, uAir);
  // With the air out it goes slack all over.
  float slack = 1.0 - clamp(uAir, 0.0, 1.0);
  vec2 q = em * 5.0 + uSeed;
  slope += slack * 0.8 * vec2(fbm(q + vec2(0.12, 0)) - fbm(q - vec2(0.12, 0)), fbm(q + vec2(0, 0.12)) - fbm(q - vec2(0, 0.12))) / 0.24;
  vec3 n = normalize(vec3(-slope.x, slope.y, 0.9));
  float c = cos(uRot), k = sin(uRot);
  n.xy = mat2(c, -k, k, c) * n.xy;
  vec3 view = vec3(0.0, 0.0, 1.0), r = reflect(-view, n);
  r.xy += uLean * 0.35;
  float light = studio(r), fresnel = pow(1.0 - n.z, 3.0);
  vec3 tint = hue(uAccent, uTurn);
  tint = mix(tint, vec3(dot(tint, vec3(0.3, 0.6, 0.1))), uSilver);
  if (uSilver > 0.5) tint = vec3(0.74, 0.77, 0.82);
  vec3 deep = tint * tint * 0.55;
  vec3 col = mix(deep, tint, smoothstep(0.1, 0.55, light));
  col = mix(col, mix(tint, vec3(1.0), 0.88), smoothstep(0.6, 1.25, light));
  // Neighbouring colour bounces into the underside.
  col += hue(tint, 0.5) * 0.16 * smoothstep(0.1, -0.8, n.y);
  col = mix(col, mix(tint, vec3(1.0), 0.5), fresnel * 0.3);
  // The flat seam all round.
  float seam = smoothstep(-0.017, -0.011, d);
  col = mix(col, mix(tint, vec3(1.0), 0.18) * (0.72 + 0.3 * noise(foot * 90.0)), seam * 0.75);
  col *= 1.0 - 0.3 * smoothstep(0.006, 0.0, abs(d + 0.018));
  color = vec4(col * alpha, alpha);
}`;

/** The height of a film blown up inside a shape, with its slope and the distance to the edge. All in ems. */
function inflate(layout: Layout, char: string, scale: number) {
  const em = layout.size;
  const pad = MARGIN * em;
  const letter = layout.letters.find((c) => c.char === char)!;
  const box = { x: letter.x - pad, y: letter.y - em * 0.8 - pad, width: letter.width + pad * 2, height: em * 1.06 + pad * 2 };
  const mask = maskOf(layout, box, scale, [letter]);
  const { width: w, height: h } = mask;
  // A little fatter than the font, with softer corners.
  const edge = distances(mask).map((d) => d / em - 0.034);
  const u = new Float32Array(w * h);
  const inside: number[] = [];
  for (let i = w; i < u.length - w; i++) if (edge[i] < 0) inside.push(i);
  const cell = 1 / (scale * em);
  for (let pass = 0; pass < 90; pass++) for (const i of inside) u[i] += 1.82 * ((u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + cell * cell) / 4 - u[i]);
  const data = new Float32Array(w * h * 4);
  for (let i = w; i < u.length - w; i++) {
    data[i * 4] = u[i];
    data[i * 4 + 1] = (u[i + 1] - u[i - 1]) / (2 * cell);
    data[i * 4 + 2] = (u[i + w] - u[i - w]) / (2 * cell);
  }
  for (let i = 0; i < edge.length; i++) data[i * 4 + 3] = edge[i];
  return { data, width: w, height: h, box: { width: w / scale, height: h / scale }, offset: { x: -pad + w / scale / 2, y: -em * 0.8 - pad + h / scale / 2 } };
}

type Shape = ReturnType<typeof inflate> & { texture: WebGLTexture };
type Balloon = { shape: Shape; x: number; y: number; mx: number; my: number; vx: number; vy: number; rot: number; vr: number; air: number; va: number; empty: number };

const balloons =
  (text: string, foil: string, air: number): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment, vertex);
    if (!pass) return null;
    const { gl } = pass;
    const fit = createFitter(root, { weight: 800, tracking: 0.06, leading: 1.02, fill: [0.86, 0.68] });
    let layout: Layout | null = null;
    let shapes = new Map<string, Shape>();
    let set: Balloon[] = [];
    let start = -1;
    let pressed = false;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const build = (next: Layout, dpr: number) => {
      for (const s of shapes.values()) gl.deleteTexture(s.texture);
      shapes = new Map();
      const scale = Math.min(dpr, 170 / next.size);
      set = next.letters.map((c, i) => {
        let shape = shapes.get(c.char);
        if (!shape) {
          const made = inflate(next, c.char, scale);
          shapes.set(c.char, (shape = { ...made, texture: fieldTexture(gl, made.width, made.height, made.data, 4) }));
        }
        const old = set[i];
        return {
          ...(old ?? { mx: 0, my: 0, vx: 0, vy: 0, rot: 0, vr: 0, air: 0, va: 0, empty: 0 }),
          shape, x: c.x + shape.offset.x, y: c.y + shape.offset.y,
        };
      });
    };

    return {
      press: () => void (pressed = true),
      draw(f) {
        const next = fit(text, f.width, f.height);
        if (next !== layout) build((layout = next), f.dpr);
        if (start < 0) start = f.time;
        const em = layout.size;
        const age = f.time - start;

        if (pressed) {
          pressed = false;
          const near = set.reduce((a, b) => (Math.hypot(a.x - f.pointer.x, a.y - f.pointer.y) < Math.hypot(b.x - f.pointer.x, b.y - f.pointer.y) ? a : b));
          near.empty = 1.1;
          near.vy += em * 1.5;
          near.vr += near.x < f.pointer.x ? -5 : 5;
        }
        set.forEach((b, i) => {
          if (f.still) return Object.assign(b, { mx: 0, my: Math.sin(i * 1.9) * em * 0.03, rot: Math.sin(i * 2.4) * 0.05, air });
          b.empty = Math.max(0, b.empty - f.dt);
          const full = b.empty > 0 ? 0.04 : age > i * 0.09 ? air : 0;
          [b.air, b.va] = springStep(b.air, b.va, full, b.empty > 0 ? 40 : 90, b.empty > 0 ? 14 : 8.5, f.dt);
          const dx = b.x + b.mx - f.pointer.x, dy = b.y + b.my - f.pointer.y;
          const far = Math.hypot(dx, dy) || 1, push = f.pointer.over * Math.max(0, 1 - far / (em * 0.9)) ** 1.5 * em;
          const goalX = Math.sin(age * 0.7 + i * 1.3) * em * 0.018 + (dx / far) * push * 0.5;
          const goalY = Math.sin(age * 1.1 + i * 1.9) * em * 0.03 + (dy / far) * push * 0.4 + (1 - Math.min(1, b.air / air)) * em * 0.12;
          [b.mx, b.vx] = springStep(b.mx, b.vx, goalX, 60, 6, f.dt);
          [b.my, b.vy] = springStep(b.my, b.vy, goalY, 60, 6, f.dt);
          [b.rot, b.vr] = springStep(b.rot, b.vr, Math.sin(age * 0.8 + i * 2.4) * 0.045 + (b.mx / em) * 0.9, 50, 5, f.dt);
        });

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const [r, g, b] = f.colors.background.rgb;
        const shared = {
          uSize: [f.width, f.height], uDpr: f.dpr, uAccent: f.colors.accent.rgb, uDark: r + g + b < 1.5 ? 1 : 0, uEm: em,
          uSilver: foil === "silver" ? 1 : 0, uLean: [(f.pointer.x / f.width - 0.5) * f.pointer.over, (0.5 - f.pointer.y / f.height) * f.pointer.over],
        };
        for (const shade of [1, 0])
          set.forEach((one, i) => {
            const lift = Math.max(0, one.air);
            pass.use(null, {
              ...shared, uShade: shade, uTile: [one.shape.box.width, one.shape.box.height], uAt: [one.x, one.y], uRot: one.rot,
              uMove: [one.mx + shade * em * 0.03, one.my + shade * em * (0.05 + 0.09 * lift)],
              uScale: 0.9 + 0.1 * Math.min(1.25, lift), uAir: lift * 1.15, uSeed: i * 7.3,
              uTurn: foil === "party" ? [0, 2.2, -0.75, 3.4, 0.7, -1.7][i % 6] : 0,
            }, { uShape: one.shape.texture });
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          });
      },
      dispose: pass.dispose,
    };
  };

export function BalloonText({ text, foil = "accent", air = 1, as, className }: BalloonTextProps) {
  const setup = React.useMemo(() => balloons(text, foil, air), [text, foil, air]);
  return <LetteringScene text={text} as={as} setup={setup} className={className} />;
}
