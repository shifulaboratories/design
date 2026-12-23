"use client";

/**
 * EyeToGalaxy: an eye opens, you fall into the iris, and its fibres wind up into the arms of a galaxy.
 *
 * Use when: the message is about vision, curiosity or scale, such as a camera, an observatory, a research lab or an AI that sees.
 *
 * Usage:
 * ```tsx
 * <EyeToGalaxy chapters={[{ title: "Look closer." }, { title: "Closer." }, { title: "There is a lot in there." }]} />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";
import { changes, ease, lean, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type EyeToGalaxyProps = {
  /** Three chapters: the eye, the iris up close and the galaxy. */
  chapters: Chapter[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

const fragment = `
uniform vec2 uAt, uGaze, uCopy; uniform float uDpr, uScale, uOpen, uPupil, uWind, uTilt, uStars, uSpin, uCore, uHeight;
uniform vec3 uAccent;
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
  return s;
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
/** Noise around a circle, without a seam where the angle wraps. */
float around(float a, float r, float wide, float deep) { return noise(vec2(cos(a), sin(a)) * wide + 40.0 + r * deep * vec2(0.7, 0.71)); }
float fibres(float a, float r) {
  float wave = (around(a, r, 5.0, 3.0) - 0.5) * 0.22;
  float f = 0.0;
  f += around(a + wave, r, 13.0, 1.2) * 0.5;
  f += (1.0 - abs(around(a + wave * 0.7, r, 30.0, 1.6) * 2.0 - 1.0)) * 0.35;
  f += (1.0 - abs(around(a - wave * 0.5, r, 58.0, 2.4) * 2.0 - 1.0)) * 0.25;
  return f;
}
/** Height of the eye's opening at x: the lids meet at the corners. */
float lid(float x, float high, float lean) {
  float k = clamp(1.0 - pow(abs(x - lean * 0.18) / 2.32, 2.0), 0.0, 1.0);
  return high * pow(k, 0.72);
}
vec3 stars(vec2 at, float show) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float size = i == 0 ? 26.0 : i == 1 ? 58.0 : 131.0;
    vec2 g = at / size + float(i) * 7.3, cell = floor(g);
    float r = hash(cell + 2.0);
    vec2 d = (fract(g) - 0.2 - 0.6 * vec2(hash(cell + 3.7), hash(cell + 9.1))) * size;
    float b = step(i == 0 ? 0.5 : 0.62, r) * show, big = i == 2 ? 1.5 : i == 1 ? 1.0 : 0.7;
    vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.72), hash(cell + 5.5));
    c += tint * b * (smoothstep(big + 0.6, big * 0.3, length(d)) * 0.8);
    if (i == 2) c += tint * b * (exp(-abs(d.x) * 0.35 - abs(d.y) * 2.4) + exp(-abs(d.y) * 0.35 - abs(d.x) * 2.4)) * 0.4;
  }
  return c;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, s = (at - uAt) / uScale;
  float px = 1.0 / (uScale * uDpr);

  // Space, with a little dust.
  vec3 night = vec3(0.012, 0.012, 0.026) + (uAccent * 0.05 + vec3(0.02, 0.02, 0.05)) * pow(fbm(at / uHeight * 2.4), 2.0) * uStars;
  night += stars(at, uStars);

  // The iris is a disc that tips back as it turns into a galaxy.
  vec2 q = s - uGaze * (1.0 - uWind);
  q = turn(-0.42 * uTilt) * q;
  q.y /= mix(1.0, 0.5, uTilt);
  float r = length(q), a = atan(q.y, q.x);
  float wound = a + uWind * 3.4 * log(max(r, 0.02) + 0.06) + uSpin;
  float f = fibres(wound, r);

  // Iris.
  float in_ = smoothstep(uPupil, 1.0, r);
  vec3 deep = pow(uAccent, vec3(1.5)) * 0.34, bright = mix(uAccent, vec3(1.0, 0.86, 0.6), 0.42);
  vec3 iris = mix(deep, bright, smoothstep(0.3, 0.86, f) * (1.12 - in_ * 0.55));
  float frill = uPupil + 0.2 + 0.05 * around(a, 0.0, 9.0, 0.0);
  iris = mix(iris, mix(vec3(0.5, 0.25, 0.08), bright, f) * 1.05, smoothstep(frill + 0.05, frill - 0.08, r) * 0.75);
  iris *= 0.62 + 0.55 * smoothstep(-1.0, 0.9, dot(q, normalize(vec2(0.35, -1.0)))) ;
  iris *= smoothstep(1.02, 0.84, r) * 0.85 + 0.15;
  iris *= smoothstep(uPupil - 0.02, uPupil + 0.07, r + (f - 0.5) * 0.03);

  // Galaxy: the same fibres, lit from the middle and thinned into arms.
  float arms = 0.5 + 0.5 * cos((a + 3.4 * log(max(r, 0.02) + 0.06) + uSpin) * 2.0);
  float dust = fbm(q * 5.0 + 9.0) * 0.6 + f * 0.6;
  float glow = exp(-r * 1.75) * 1.25;
  float arm = pow(arms, 1.6) * smoothstep(0.35, 0.95, dust) + 0.18 * dust;
  vec3 outer = mix(uAccent, vec3(0.42, 0.55, 1.0), 0.55), inner = mix(uAccent, vec3(1.0, 0.85, 0.66), 0.65);
  vec3 disc = mix(inner, outer, smoothstep(0.1, 0.95, r)) * arm * glow * 2.4;
  disc += vec3(1.0, 0.4, 0.55) * pow(arms, 3.0) * smoothstep(0.52, 0.8, noise(q * 15.0) * 0.6 + noise(q * 37.0 + 5.0) * 0.4) * glow * 1.1;
  vec2 grid = turn(uSpin * 0.2) * q * 30.0, cell = floor(grid);
  float spark = hash(cell);
  disc += vec3(0.9, 0.93, 1.0) * step(0.55, spark) * smoothstep(0.16, 0.02, length(fract(grid) - 0.3 - 0.4 * vec2(hash(cell + 4.0), hash(cell + 8.0)))) * (arm + 0.15) * glow * 2.2;
  float lane = smoothstep(0.55, 0.95, 0.5 + 0.5 * cos((a + 3.4 * log(max(r, 0.02) + 0.06) + uSpin) * 2.0 + 1.5)) * smoothstep(0.08, 0.3, r);
  disc *= 1.0 - 0.6 * lane * smoothstep(0.35, 0.6, dust);
  vec2 ball = turn(-0.42 * uTilt) * s; ball.y /= mix(1.0, 0.72, uTilt);
  float mid = length(ball);
  vec3 core = vec3(1.0, 0.93, 0.8) * exp(-mid * mid * 160.0) * 1.3 + inner * (exp(-mid * 8.0) * 0.95 + exp(-mid * 3.0) * 0.28);
  vec3 galaxy = night * (1.0 - 0.7 * smoothstep(1.2, 0.0, r)) + disc * smoothstep(1.9, 0.9, r) + core * uCore;

  vec3 c;
  float inside = smoothstep(1.0 + px * 2.0, 1.0 - px * 2.0, r);
  if (uWind < 1.0) {
    // The white of the eye, round and shaded by the lids.
    vec2 g = s;
    float up = lid(g.x, 1.02 * uOpen, 1.0), low = lid(g.x, 0.78 * mix(0.55, 1.0, uOpen), -0.6);
    float edge = min(up - g.y, g.y + low);
    float shade = smoothstep(0.0, 0.75, up - g.y) * smoothstep(-0.05, 0.4, g.y + low) * smoothstep(2.25, 0.8, abs(g.x));
    vec3 white = vec3(0.68, 0.66, 0.68) * (0.14 + 0.72 * shade);
    float vein = smoothstep(0.1, 0.0, abs(fbm(g * vec2(1.6, 4.5) + 3.0) - 0.5)) * smoothstep(1.1, 2.0, abs(g.x));
    white = mix(white, white * vec3(1.0, 0.62, 0.58), vein * 0.4 + smoothstep(1.7, 2.3, abs(g.x)) * 0.4);
    white *= 1.0 - 0.45 * smoothstep(1.2, 1.0, length(g - uGaze));
    vec3 eye = mix(white, iris * (0.25 + 0.85 * smoothstep(0.0, 0.5, up - g.y)), inside);
    // A window and a lamp on the wet surface.
    vec2 w = g - uGaze * 0.55 - vec2(-0.36, 0.4); w.x += w.y * 0.12;
    float pane = smoothstep(0.02, -0.01, max(abs(w.x) - 0.17, abs(w.y) - 0.21)) * step(0.013, abs(w.x)) * step(0.013, abs(w.y));
    eye += vec3(0.85, 0.92, 1.0) * pane * (0.8 + w.y * 0.8) * (1.0 - uWind);
    eye += vec3(1.0, 0.9, 0.8) * smoothstep(0.07, 0.03, length(g - uGaze * 0.55 - vec2(0.36, -0.36))) * 0.35 * (1.0 - uWind);

    // Skin in low light: only the folds and the wet rim catch any.
    float above = g.y - up, below = -low - g.y;
    float pores = fbm(g * 9.0) * 0.5 + noise(g * 46.0) * 0.25;
    vec3 warm = mix(vec3(0.42, 0.24, 0.19), uAccent * 0.5, 0.18);
    float fold = lid(g.x * 0.93, 1.02 * mix(0.75, 1.0, uOpen), 1.0) + 0.34 - (1.0 - uOpen) * 0.1;
    float light = 0.32 * exp(-max(above, 0.0) * 1.4) * step(0.0, above) + 0.36 * exp(-max(below, 0.0) * 1.3) * step(0.0, below);
    light *= 1.0 - 0.78 * exp(-pow((g.y - fold) * 13.0, 2.0)) * step(0.0, above) * smoothstep(2.3, 1.6, abs(g.x));
    light += 0.16 * exp(-pow((g.y - fold - 0.16) * 6.0, 2.0)) * step(0.0, above);
    light *= smoothstep(3.3, 0.8, length(g * vec2(1.0, 1.25)));
    vec3 skin = warm * light * (0.75 + pores * 0.6) * 2.1 + vec3(0.02, 0.016, 0.022);
    float rim = smoothstep(0.075, 0.0, below) * step(0.0, below) * smoothstep(2.3, 1.5, abs(g.x));
    skin = mix(skin, vec3(0.62, 0.34, 0.3) * (0.5 + 0.5 * pores), rim * 0.75);
    skin = mix(vec3(0.02, 0.012, 0.014), skin, smoothstep(0.0, 0.055, max(above, below + 0.04)));

    c = mix(skin, eye, smoothstep(-px * 1.5, px * 1.5, edge));
    // Lashes: curved hairs rooted along both lids.
    float hair = 0.0;
    for (int i = 0; i < 46; i++) {
      float k = (float(i) + 0.5) / 46.0 * 2.0 - 1.0, j = hash(vec2(float(i), 2.0));
      float x0 = k * 2.12 + (j - 0.5) * 0.05;
      bool top = true;
      float y0 = lid(x0, 1.02 * uOpen, 1.0);
      float long_ = (0.42 + 0.22 * j) * (0.55 + 0.45 * smoothstep(-1.0, 0.7, k)) * smoothstep(1.0, 0.86, abs(k));
      vec2 h = g - vec2(x0, y0);
      vec2 dir = normalize(vec2(k * 0.95 + (j - 0.5) * 0.3, mix(-0.55, 0.75, uOpen)));
      float t = clamp(dot(h, dir) / max(long_, 0.01), 0.0, 1.0);
      vec2 bend = dir * t * long_ + vec2(0.0, 0.16) * t * t * long_ * 2.0 - vec2(0.0, 0.1) * sin(t * 3.14) * long_;
      hair = max(hair, smoothstep(px * 1.2, -px * 0.6, length(h - bend) - 0.014 * (1.0 - t * 0.9)));
      // The lower ones are short and sparse.
      if ((i & 1) == 0) {
        vec2 h2 = g - vec2(x0 * 0.95, -lid(x0 * 0.95, 0.78 * mix(0.55, 1.0, uOpen), -0.6) - 0.05);
        vec2 d2 = normalize(vec2(k * 0.8 + (j - 0.5) * 0.4, -0.8));
        float l2 = 0.17 * (0.6 + j * 0.6), t2 = clamp(dot(h2, d2) / l2, 0.0, 1.0);
        hair = max(hair, 0.8 * smoothstep(px * 1.2, -px * 0.5, length(h2 - d2 * t2 * l2) - 0.007 * (1.0 - t2)));
      }
    }
    c = mix(c, vec3(0.016, 0.01, 0.012), hair);
    // As the iris winds up, everything around it falls into the dark.
    vec3 loose = mix(galaxy * smoothstep(0.35, 1.0, uWind) + night * (1.0 - uWind), iris * (1.0 + uWind), inside * (1.0 - smoothstep(0.2, 0.9, uWind)));
    loose = max(loose, galaxy * smoothstep(0.2, 0.9, uWind));
    c = mix(c, loose, smoothstep(0.0, 0.3, uWind));
  } else c = galaxy;
  // Quiet behind the words.
  float words = uCopy.x > 0.0 ? smoothstep(uCopy.x * 1.15, uCopy.x * 0.5, at.x) : smoothstep(uCopy.y * 1.0, uCopy.y * 1.25, at.y);
  c *= 1.0 - 0.72 * words;
  c = c / (1.0 + max(c - 0.75, 0.0) * 0.7);
  color = vec4(clamp(c, 0.0, 1.0) + (hash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
}`;

const scene =
  (story: StoryState): SceneSetup =>
  (canvas) => {
    const made = createProgram(canvas, fullScreenVertex, fragment);
    if (!made) return null;
    const { gl, set, dispose } = made;
    const changed = changes();
    return {
      dispose,
      draw(f) {
        if (!changed(f, story)) return;
        const p = story.current;
        const space = room(f, story);
        const look = lean(f);
        const fit = Math.min(space.width / 4.9, space.height / 3.3);
        const fill = Math.min(space.width, space.height) / 1.9;
        const closer = ease(p, 0.16, 0.46);
        const wind = ease(p, 0.46, 0.72);
        const away = ease(p, 0.62, 0.96);
        const scale = lerp(lerp(fit, fill, closer), Math.min(space.width / 1.95, space.height / 1.3), away);

        gl.viewport(0, 0, canvas.width, canvas.height);
        set("uAt", [space.x, f.height - space.y]);
        set("uDpr", canvas.width / f.width);
        set("uHeight", f.height);
        set("uScale", scale);
        set("uCopy", story.still ? [-1, f.height * 2] : f.width >= 768 ? [f.width * 0.42, 0] : [0, f.height * 0.58]);
        // It wakes up, notices you, then looks straight back.
        set("uOpen", lerp(0.34, 1, ease(p, 0.01, 0.12)));
        set("uGaze", [look.x * 0.3 * (1 - closer) - 0.3 * (1 - ease(p, 0.08, 0.2)), -look.y * 0.16 * (1 - closer)]);
        set("uPupil", lerp(lerp(0.42, 0.3, ease(p, 0.06, 0.16)), 0.015, ease(p, 0.36, 0.58)));
        set("uWind", wind);
        set("uCore", ease(p, 0.52, 0.72));
        set("uTilt", ease(p, 0.6, 0.94));
        set("uStars", ease(p, 0.5, 0.74));
        set("uSpin", clamp(p - 0.4) * 1.9);
        set("uAccent", f.colors.accent.rgb);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };

export function EyeToGalaxy({ chapters, as, screens = 6, className }: EyeToGalaxyProps) {
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.3, 0.68]}
      screens={screens}
      rest={0.96}
      scene={scene}
      night="#07070d"
      label="An eye opens. The view falls into its iris, which winds up into a spiral galaxy"
      className={className}
    />
  );
}
