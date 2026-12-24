"use client";
/**
 * LenticularText: a ridged plastic card, like the ones in cereal boxes, that shows a different word
 * from each angle. Tilt it with the cursor, a drag or the arrow keys and the words flip and float.
 *
 * Use when: two to four short messages share one spot, like an offer, an event line-up or a before and after.
 *
 * Usage:
 * ```tsx
 * <LenticularText words={["Now you see it", "Now you don't"]} />
 * ```
 */
import * as React from "react";
import { createFitter, LetteringScene, type LetteringSceneProps } from "@/lib/lettering";
import type { SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { cn } from "@/lib/utils";

export type LenticularTextProps = {
  /** Two to four short lines, one for each angle. */
  words: string[];
  /** Seconds each word faces you before the card rocks on. 0 only moves by hand. */
  hold?: number;
  /** Width of one plastic ridge, in px. Finer on narrow screens. */
  ridge?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

const MOST = 4;

const fragment = `
uniform highp sampler2DArray uArt; uniform vec2 uHalf, uLean; uniform float uView, uWords, uRidge, uRadius, uSoft;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float lum(vec3 c) { return dot(toLinear(c), vec3(0.2126, 0.7152, 0.0722)); }
/** Black or white, whichever reads better on a colour. */
vec3 over(vec3 back) { return lum(back) > 0.19 ? vec3(0.07, 0.065, 0.08) : vec3(1.0); }
vec3 paper(float k) {
  if (k < 0.5) return uAccent;
  if (k < 1.5) return uDark > 0.5 ? vec3(0.95, 0.94, 0.92) : vec3(0.09, 0.09, 0.11);
  if (k < 2.5) return hue(uAccent, 2.4);
  return hue(uAccent, -0.9);
}
/** One printed picture: its word, and a pattern further back that slides the other way. */
vec3 picture(float k, vec2 p, float slide) {
  vec3 back = paper(k), ink = over(back);
  vec2 far = p + vec2(slide * 58.0, 0.0);
  float w = fwidth(p.x) + 0.6, mark;
  if (k < 0.5) { float r = length(far - vec2(uHalf.x * 0.55, uHalf.y * 0.4)); mark = smoothstep(w, -w, abs(mod(r, 46.0) - 23.0) - 10.0); }
  else if (k < 1.5) { vec2 c = mod(far + vec2(floor(far.y / 26.0) * 13.0, 0.0), 26.0) - 13.0; mark = smoothstep(w, -w, length(c) - 4.6 - 3.0 * far.x / uHalf.x); }
  else if (k < 2.5) mark = smoothstep(w, -w, abs(mod(far.x + far.y * 0.8, 40.0) - 20.0) - 9.0);
  else { vec2 c = abs(mod(far, 34.0) - 17.0); mark = smoothstep(w, -w, min(c.x, c.y) - 2.0); }
  vec3 c = mix(back, ink, mark * 0.13);
  vec2 uv = (p - vec2(slide * 26.0, 0.0)) / uHalf * 0.5 + 0.5;
  // The word floats above the pattern, with its shadow in between.
  vec2 lift = vec2(slide * 20.0 - 4.0, 9.0) / uHalf * 0.5;
  float shade = texture(uArt, vec3((uv + lift).x, 1.0 - (uv + lift).y, k)).a;
  c = mix(c, back * 0.35, shade * (lum(ink) > 0.5 ? 0.5 : 0.28));
  float word = texture(uArt, vec3(uv.x, 1.0 - uv.y, k)).a;
  return mix(c, ink, word);
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr - uSize * 0.5;
  // A card held in the hand: turn the eye's ray into the card's own flat space.
  const float eye = 1150.0;
  float cy = cos(uLean.x), sy = sin(uLean.x), cx = cos(uLean.y), sx = sin(uLean.y);
  vec3 right = vec3(cy, 0.0, -sy), up = vec3(sy * sx, cx, cy * sx), n = cross(right, up);
  vec3 from = vec3(0.0, 0.0, eye), dir = normalize(vec3(at, -eye));
  float t = -dot(from, n) / dot(dir, n);
  vec3 hit = from + dir * t;
  vec2 p = vec2(dot(hit, right), dot(hit, up));
  float edge = box(p, uHalf, uRadius), a = smoothstep(0.7, -0.7, edge * uDpr) ;
  float drop = box(at - vec2(-uLean.x * uSoft, -uSoft * 0.7 + uLean.y * uSoft), uHalf * vec2(0.97, 0.94), uRadius);
  vec4 back = vec4(0.0, 0.0, 0.0, (uDark > 0.5 ? 0.55 : 0.26) * smoothstep(uSoft, -uSoft * 1.2, drop));
  if (a <= 0.0) { color = back; return; }

  float id = floor(p.x / uRidge), u = fract(p.x / uRidge) - 0.5;
  // The angle a ridge is seen from differs across the card, so a flip sweeps over it.
  float seen = uView + (p.x / uHalf.x) * 0.2 + u * 0.16;
  float k = mod(floor(seen), uWords), slide = fract(seen) - 0.5;
  // Each ridge magnifies one thin strip of the print.
  vec2 q = vec2((id + 0.5 + u * 0.55) * uRidge, p.y);
  vec3 c = picture(k, q, slide);
  // Close to a flip the next picture ghosts through.
  float turn = smoothstep(0.42, 0.5, abs(slide));
  c = mix(c, picture(mod(k + sign(slide) + uWords, uWords), q, -slide), turn * 0.45);

  // The plastic: rounded ridges, each with its own small highlight.
  vec3 bump = normalize(right * u * 1.3 + n);
  vec3 toLight = normalize(vec3(-260.0, 420.0, 520.0) - hit), toEye = normalize(from - hit);
  float line = pow(max(dot(bump, normalize(toLight + toEye)), 0.0), 90.0);
  float sheen = exp(-pow((p.x / uHalf.x * 0.8 + p.y / uHalf.y * 0.32 - uLean.x * 5.0) * 2.1, 2.0));
  c *= 0.93 + 0.1 * cos(u * 6.283);
  c += line * 0.32 + sheen * (0.05 + 0.07 * smoothstep(0.12, 0.45, abs(u + 0.18)));
  vec3 rainbow = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + p.x / uHalf.x * 5.0 + uLean.x * 22.0 + u * 2.4);
  c += (rainbow - 0.4) * sheen * 0.1;
  c += smoothstep(-2.2, -0.6, edge) * 0.28;
  color = vec4(clamp(c, 0.0, 1.0) * a, a) + back * (1.0 - a);
}`;

const card =
  (words: string[], hold: number, ridge: number): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    if (!pass) return null;
    const { gl, program } = pass;
    const fit = createFitter(root, { weight: 800, fill: [0.86, 0.66], leading: 0.98 });
    const art = gl.createTexture();
    const sheet = document.createElement("canvas");
    const count = words.length;
    let drawn = "";
    // The view runs on without end; its whole part picks the word and 0.5 faces it squarely.
    let view = 0.5, goal = 0.5, rest = 0, yaw = 0;
    let leanX = 0, leanY = 0;

    const step = (by: number) => {
      goal = Math.floor(goal) + 0.5 + by;
      rest = 0;
    };
    return {
      press: () => step(1),
      key: (key) => {
        if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
        step(key === "ArrowRight" ? 1 : -1);
        return true;
      },
      draw(f) {
        const halfW = Math.min(f.width * 0.44, f.height * 1.25), halfH = f.height * 0.385;
        const layouts = words.map((w) => fit(w, halfW * 2, halfH * 2));
        const key = layouts.map((l) => l.key).join() + f.dpr;
        if (key !== drawn) {
          drawn = key;
          const w = Math.round(halfW * 2 * f.dpr), h = Math.round(halfH * 2 * f.dpr);
          Object.assign(sheet, { width: w, height: h });
          const ctx = sheet.getContext("2d", { willReadFrequently: true })!;
          gl.bindTexture(gl.TEXTURE_2D_ARRAY, art);
          gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, w, h, count, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          layouts.forEach((layout, i) => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
            ctx.font = layout.font;
            for (const c of layout.letters) ctx.fillText(c.char, c.x, c.y);
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
          });
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }

        const dragged = f.yaw - yaw;
        yaw = f.yaw;
        const over = f.still ? 0 : f.pointer.over;
        if (Math.abs(dragged) > 1e-4) {
          goal += dragged * 0.9;
          rest = 0;
        } else if (f.still) goal = Math.floor(goal) + 0.5;
        else if ((rest += f.dt) > 0.6) {
          // Let go and it settles on the word it is closest to facing.
          goal += (Math.floor(goal) + 0.5 - goal) * (1 - Math.exp(-f.dt * 5));
          if (hold > 0 && over < 0.5 && rest > hold + 1.4) {
            step(1);
          }
        }
        view += (goal - view) * (f.dt ? 1 - Math.exp(-f.dt * 3.4) : 1);
        // The card rocks as the view changes, and follows the cursor.
        const px = (f.pointer.x / f.width - 0.5) * over, py = (f.pointer.y / f.height - 0.5) * over;
        const sway = f.still ? 0.09 : Math.sin(f.time * 0.8) * 0.05 * (1 - over);
        const tiltX = Math.max(-0.5, Math.min(0.5, (goal - view) * 0.75)) + px * 0.7 + sway;
        const tiltY = py * 0.5 + (f.still ? 0.04 : Math.cos(f.time * 0.63) * 0.03);
        const ease = f.dt ? 1 - Math.exp(-f.dt * 9) : 1;
        leanX += (tiltX - leanX) * ease;
        leanY += (tiltY - leanY) * ease;

        const [r, g, b] = f.colors.background.rgb;
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, art);
        pass.use(null, {
          uSize: [f.width, f.height], uDpr: f.dpr, uTime: f.time, uAccent: f.colors.accent.rgb, uDark: r + g + b < 1.5 ? 1 : 0,
          uHalf: [halfW, halfH], uLean: [leanX, leanY], uWords: count, uRidge: ridge * Math.max(0.6, Math.min(1, halfW / 260)), uSoft: Math.min(38, f.width / 2 - halfW), uRadius: Math.min(18, halfH * 0.12),
          // Tilting towards the cursor shows a little of the neighbouring words.
          uView: view + px * 0.72 + count * 64,
        });
        pass.fill();
      },
      dispose: pass.dispose,
    };
  };

export function LenticularText({ words, hold = 1.8, ridge = 4, as, className }: LenticularTextProps) {
  const key = words.slice(0, MOST).join("\u0000");
  const setup = React.useMemo(() => card(key.split("\u0000"), hold, ridge), [key, hold, ridge]);
  return <LetteringScene text={words.join(", ")} as={as} setup={setup} drag maxPitch={0} className={cn("h-[clamp(20rem,45cqi,24rem)]", className)} />;
}
