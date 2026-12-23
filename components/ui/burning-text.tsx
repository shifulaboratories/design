"use client";
/**
 * BurningText: words on fire. Flames lick off the letters, then a glowing edge eats through the word
 * and leaves the next one behind, still hot. The cursor fans the flames.
 *
 * Use when: a launch, drop, game or countdown needs a headline with real heat, or a list of claims to burn through.
 *
 * Usage:
 * ```tsx
 * <BurningText words={["Old habits", "New rules"]} />
 * ```
 */
import * as React from "react";
import { createFitter, LetteringScene, smooth, type LetteringSceneProps, type Layout } from "@/lib/lettering";
import type { SceneSetup } from "@/lib/scene";
import { canDrawFloat, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type BurningTextProps = {
  /** Words or short lines, shown one after the other. One word simply stays on fire. */
  words: string[];
  /** Seconds a word holds before it burns away. 0 waits for a press. */
  hold?: number;
  /** Seconds the fire takes to cross a word. */
  duration?: number;
  /** Height of the flames while a word holds, 0 to 1. */
  heat?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

/** Where the fire has got to: below 0 is untouched, above 0 has burned. */
const front = `
uniform sampler2D uWords; uniform float uBurn, uEm, uClock;
vec2 inkAt(vec2 at) { vec2 uv = at / uSize; return texture(uWords, vec2(uv.x, 1.0 - uv.y)).ra; }
float burnt(vec2 at) {
  vec2 q = at / uEm;
  float ragged = fbm(q * 2.6 + 3.0) * 0.75 + noise(q * 11.0) * 0.14 + noise(q * 27.0) * 0.06;
  return uBurn * 2.7 - 0.35 - at.x / uSize.x * 0.95 - (ragged - 0.45) * 0.5;
}`;

/** One step of the fire: hot gas rises, swirls and cools, and burning ink feeds it. */
const simulate = `${front}
uniform sampler2D uHeat; uniform vec2 uGrid, uFan; uniform float uFlames;
void main() {
  vec2 at = gl_FragCoord.xy / uGrid * uSize, q = at / uEm;
  float old = texture(uHeat, gl_FragCoord.xy / uGrid).r;
  // Gas that is hotter climbs faster. Eddies drift up with it.
  vec2 swirl = vec2(noise(q * 5.5 + vec2(0.0, -uClock * 2.6)) - noise(q * 5.5 + vec2(9.0, -uClock * 2.6)),
                    noise(q * 4.0 + vec2(5.0, -uClock * 2.0)) - 0.5);
  float near = exp(-pow(length(at - uPointer) / (uEm * 0.55), 2.0)) * uOver;
  vec2 flow = vec2(swirl.x * 0.021, 0.021 + 0.015 * old + swirl.y * 0.011) + uFan * near;
  vec2 from = (at - flow * uEm) / uSize;
  float heat = texture(uHeat, from).r;
  heat = max(0.0, heat * 0.962 - 0.0105 - 0.016 * noise(q * 8.0 + vec2(3.0, -uClock * 4.0)));
  vec2 ink = inkAt(at);
  float b = burnt(at);
  float edge = smoothstep(-0.05, 0.0, b) * smoothstep(0.11, 0.02, b) * ink.x;
  // At rest only patches of the letters burn, and the patches wander.
  float patches = smoothstep(0.46, 0.78, noise(q * 3.2 + vec2(uClock * 0.5, -uClock * 0.9)));
  float word = mix(ink.x, ink.y, smoothstep(0.05, 0.16, b));
  float feed = max(edge * 1.25, word * patches * uFlames * 0.8 + word * near * 0.75);
  heat = max(heat, feed);
  color = vec4(heat, 0.0, 0.0, 1.0);
}`;

const compose = `${front}
uniform sampler2D uHeat; uniform float uFlames;
/** Colour of glowing gas or metal, from dull red to near white. */
vec3 glow(float t) {
  vec3 c = mix(vec3(0.55, 0.05, 0.01), vec3(0.96, 0.27, 0.03), smoothstep(0.0, 0.4, t));
  c = mix(c, vec3(1.0, 0.66, 0.12), smoothstep(0.35, 0.72, t));
  return mix(c, vec3(1.0, 0.95, 0.72), smoothstep(0.72, 1.1, t));
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, uv = at / uSize, q = at / uEm;
  // Heat shimmer bends the letters a little where the gas is hot.
  float hot = texture(uHeat, uv - vec2(0.0, 0.1 * uEm / uSize.y)).r;
  vec2 wave = vec2(noise(q * 9.0 + vec2(0, -uClock * 5.0)) - 0.5, 0.0) * hot * uEm * 0.022;
  vec2 ink = inkAt(at + wave);
  float b = burnt(at);
  float heat = texture(uHeat, uv).r;
  // The old word chars just before it goes. The new one arrives glowing and cools.
  float old = ink.x * smoothstep(0.022, 0.0, b);
  float fresh = ink.y * smoothstep(0.028, 0.05, b);
  float cooling = exp(-max(b - 0.03, 0.0) * 5.5) * step(0.0, uBurn - 0.001) * (1.0 - step(0.999, uBurn));
  float char_ = smoothstep(-0.13, -0.015, b);
  float rim = smoothstep(-0.034, 0.0, b);
  vec3 dark = vec3(0.07, 0.045, 0.04);
  // Embers creep through the ink where it is burning.
  float crack = pow(1.0 - abs(fbm(q * 8.0 + 4.0) * 2.0 - 1.0), 9.0) * smoothstep(0.35, 0.8, noise(q * 5.0 + uClock));
  float lit = smoothstep(0.25, 0.8, texture(uHeat, uv).r) * uFlames;
  vec3 oldInk = mix(uForeground, dark, char_ * 0.9);
  oldInk = mix(oldInk, glow(0.55 + 0.4 * noise(q * 6.0 + uClock)), clamp(crack * lit * 0.85 + rim * 1.0 + crack * char_ * 0.7, 0.0, 1.0));
  vec3 newInk = mix(uForeground, glow(cooling * 1.05), smoothstep(0.02, 0.5, cooling));
  newInk = mix(newInk, glow(0.7), crack * lit * 0.8);
  float a = clamp(old + fresh, 0.0, 1.0);
  vec3 letters = (oldInk * old + newInk * fresh) / max(old + fresh, 1e-3);
  // Fire, mostly behind the letters so they stay readable.
  float body = smoothstep(0.05, 0.34, heat);
  float t = heat * 1.15 + (noise(q * 7.0 + vec2(0, -uClock * 4.0)) - 0.5) * 0.18;
  vec3 flame = glow(t);
  float fa = body * mix(0.93, 1.0, uDark);
  vec4 c = vec4(flame * fa, fa);
  // Light the fire throws around itself.
  float halo = 0.0;
  for (float i = 0.0; i < 6.0; i++) halo += texture(uHeat, uv + vec2(cos(i * 1.05), sin(i * 1.05) - 0.5) * uEm * 0.2 / uSize).r;
  halo *= 0.035 + 0.045 * uDark;
  c += vec4(vec3(1.0, 0.38, 0.08) * halo, halo * (1.0 - uDark * 0.7)) * (1.0 - c.a);
  float cover = a * (1.0 - 0.42 * smoothstep(0.55, 0.95, heat) * (1.0 - rim));
  c = vec4(letters * cover, cover) + c * (1.0 - cover);
  // Sparks ride up on the draught.
  for (float k = 0.0; k < 3.0; k++) {
    float cell = uEm * (0.24 + k * 0.1), rise = uClock * uEm * (0.85 + k * 0.3);
    vec2 g = vec2(at.x + sin(uClock * 2.0 + at.y / uEm * 5.0 + k * 2.0) * uEm * 0.05, at.y - rise) / cell;
    vec2 id = floor(g), f = fract(g) - 0.5, r = hash2(id + k * 17.0);
    // Look at the fire below to see whether this spark could exist.
    float under = 0.0;
    for (float j = 1.0; j < 4.0; j++) under = max(under, texture(uHeat, uv - vec2(0.0, j * 0.17 * uEm / uSize.y)).r);
    float s = smoothstep(0.075, 0.02, length((f - (r - 0.5) * 0.7) * vec2(1.0, 0.72)) * cell / uEm * (2.2 + k));
    s *= step(0.7, r.x) * smoothstep(0.35, 0.8, under) * (0.6 + 0.4 * sin(uClock * 20.0 + r.y * 40.0));
    c = vec4(glow(0.85) * s, s) + c * (1.0 - s);
  }
  color = c;
}`;

const fire =
  (words: string[], hold: number, duration: number, heat: number): SceneSetup =>
  (canvas, root) => {
    const sim = createPass(canvas, shaderInputs + simulate);
    if (!sim || !canDrawFloat(sim.gl)) return null;
    const show = createPass(canvas, shaderInputs + compose)!;
    const { gl } = sim;
    const fit = createFitter(root, { weight: 800, tracking: 0.01, fill: [0.84, 0.46], leading: 1 });
    const sheet = document.createElement("canvas");
    const ink = gl.createTexture();
    let targets: [Target, Target] | null = null;
    let layouts: (Layout | null)[] = [];
    let at = 0;
    let drawn = "";
    let burn = 0;
    let rest = 0;
    let clock = 3;
    let owed = 0;
    let pressed = false;
    const fan = { x: 0, y: 0, px: 0, py: 0 };

    return {
      press: () => void (pressed = true),
      draw(f) {
        const following = (at + 1) % words.length;
        layouts = [fit(words[at], f.width, f.height), words.length > 1 ? fit(words[following], f.width, f.height) : null];
        const key = layouts.map((l) => l?.key).join() + canvas.width;
        if (key !== drawn) {
          drawn = key;
          Object.assign(sheet, { width: canvas.width, height: canvas.height });
          const ctx = sheet.getContext("2d", { willReadFrequently: true })!;
          const planes = layouts.map((layout) => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, sheet.width, sheet.height);
            if (!layout) return null;
            ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
            // Room above for the flames.
            ctx.translate(0, f.height * 0.1);
            ctx.font = layout.font;
            for (const c of layout.letters) ctx.fillText(c.char, c.x, c.y);
            return ctx.getImageData(0, 0, sheet.width, sheet.height).data;
          });
          // One word in each channel.
          const both = new Uint8Array((planes[0]!.length / 4) * 4);
          for (let i = 0; i < both.length; i += 4) {
            both[i] = planes[0]![i + 3];
            both[i + 3] = planes[1]?.[i + 3] ?? 0;
          }
          gl.bindTexture(gl.TEXTURE_2D, ink);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sheet.width, sheet.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, both);
          smooth(gl);
        }
        const em = layouts[0]!.size;
        const cols = Math.round(Math.min(320, f.width / 2.6)), rows = Math.round((cols * f.height) / f.width);
        if (targets && (targets[0].width !== cols || targets[0].height !== rows)) {
          targets.forEach((t) => freeTarget(gl, t));
          targets = null;
        }
        const cold = !targets;
        targets ??= [createTarget(gl, cols, rows), createTarget(gl, cols, rows)];

        if (words.length > 1 && !f.still) {
          if (burn > 0) burn += f.dt / duration;
          else if ((rest += f.dt) > hold && hold > 0) burn = 0.001;
          if (pressed && burn <= 0) burn = 0.001;
          if (burn >= 1) {
            at = following;
            burn = rest = 0;
            // Redrawn below on the next frame, when the new word becomes the old one.
          }
        } else if (f.still) burn = 0;
        pressed = false;

        const [r, g, b] = f.colors.background.rgb;
        const shared = {
          uSize: [f.width, f.height], uDpr: f.dpr, uPointer: [f.pointer.x, f.height - f.pointer.y], uOver: f.still ? 0 : f.pointer.over, uDark: r + g + b < 1.5 ? 1 : 0,
          uForeground: f.colors.foreground.rgb, uAccent: f.colors.accent.rgb, uEm: em, uFlames: heat,
        };
        const ease = f.dt ? 1 - Math.exp(-f.dt * 10) : 1;
        if (f.dt) {
          fan.x += (((f.pointer.x - fan.px) / f.dt / em) * 0.004 - fan.x) * ease;
          fan.y += ((-(f.pointer.y - fan.py) / f.dt / em) * 0.004 - fan.y) * ease;
        }
        Object.assign(fan, { px: f.pointer.x, py: f.pointer.y });
        const limit = (v: number) => Math.max(-0.05, Math.min(0.05, v));

        // Fixed steps, so the fire is the same on every screen. A still picture burns for a while first.
        owed = f.still ? (cold || clock < 4 ? 70 : 0) : Math.min(owed + f.dt * 60, 3);
        for (; owed >= 1; owed--) {
          clock += 1 / 60;
          sim.use(targets[1], { ...shared, uBurn: burn, uClock: clock, uGrid: [cols, rows], uFan: [limit(fan.x), limit(fan.y)] }, { uWords: ink, uHeat: targets[0].texture });
          sim.fill();
          targets.reverse();
        }
        // After a swap the sheet still holds the old pair, so show the new word through the second channel once.
        show.use(null, { ...shared, uBurn: burn === 0 && layouts[0] !== fit(words[at], f.width, f.height) ? 1 : burn, uClock: clock }, { uWords: ink, uHeat: targets[0].texture });
        show.fill();
      },
      dispose: sim.dispose,
    };
  };

export function BurningText({ words, hold = 2.2, duration = 3.6, heat = 0.7, as, className }: BurningTextProps) {
  const key = words.join("\u0000");
  const setup = React.useMemo(() => fire(key.split("\u0000"), hold, duration, heat), [key, hold, duration, heat]);
  return <LetteringScene text={words.join(", ")} as={as} setup={setup} className={className} />;
}
