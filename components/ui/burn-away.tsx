"use client";
/**
 * BurnAway: a sheet of paper that catches fire where you touch it and burns through to whatever you put
 * behind it, with a glowing edge, scorched paper, flames, sparks and ash.
 *
 * Use when: something should be read once and gone, like a secret, a one-time code, an expiring offer or a deleted draft.
 *
 * Usage:
 * ```tsx
 * <BurnAway heading="For your eyes only" text="Touch the paper to burn it." onBurned={markRead}>
 *   <p>The door code is 4417.</p>
 * </BurnAway>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, type LiveValue, type SceneSetup } from "@/lib/scene";
import { canDrawFloat, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";
import { drawCover, loadImage } from "@/lib/textures";

export type BurnAwayProps = {
  /** Printed large on the paper. */
  heading?: string;
  /** Printed under the heading. */
  text?: string;
  /** A picture printed on the paper instead of words. */
  src?: string;
  /** Colour of the paper. */
  paper?: "white" | "cream" | "kraft";
  /** Seconds to burn through. */
  duration?: number;
  onBurned?: () => void;
  /** Text of the button that starts it without a mouse. */
  burnLabel?: string;
  /** What is behind the paper. */
  children: React.ReactNode;
  className?: string;
};

const papers = { white: ["#f6f4ef", "#24211d"], cream: ["#f1e4c8", "#33261a"], kraft: ["#c69f70", "#2c1b0d"] } as const;

/** Room around the paper for the flames and sparks, in pixels. */
const TOP = 96;
const SIDE = 16;

/** Works out once, for every point, how far the fire has to travel to get there, in pixels. */
const map = `
uniform vec2 uFrom;
void main() {
  vec2 p = gl_FragCoord.xy;
  float d = length(p - uFrom);
  // Fire climbs: it runs upwards faster than down.
  d *= 1.0 + 0.22 * (uFrom.y - p.y) / max(d, 40.0);
  d += (fbm(p * 0.012) - 0.5) * 190.0 + (noise(p * 0.06) - 0.5) * 26.0 + (noise(p * 0.21) - 0.5) * 7.0;
  color = vec4(d, 0.0, 0.0, 1.0);
}`;

const fragment = `
uniform sampler2D uSheet, uReach; uniform float uBurn, uLit, uFar;
const vec4 room = vec4(${SIDE}.0, ${SIDE}.0, ${SIDE}.0, ${TOP}.0);
float reach(vec2 p) { return texture(uReach, p / uSize).r; }
float sheet(vec2 p) {
  vec2 low = room.xy, high = uSize - room.zw, c = (low + high) * 0.5, h = (high - low) * 0.5;
  vec2 q = abs(p - c) - h + 6.0;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0;
}
/** Black, red, orange, yellow, white. */
vec3 heat(float t) { return clamp(vec3(t * 2.6, t * 2.1 - 0.62, t * 2.2 - 1.45), 0.0, 1.0); }
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  float front = uBurn * uFar - 60.0;
  float gone = front - reach(at);
  float on = smoothstep(0.7, -0.7, sheet(at));
  vec4 c = vec4(0.0);
  // The curled edge throws a shadow onto what is behind.
  vec2 lift = vec2(-7.0, 12.0);
  float over = front - reach(at + lift);
  float shade = smoothstep(12.0, -16.0, over) * smoothstep(3.0, -6.0, sheet(at + lift));
  if (uLit > 0.5) c = vec4(0.0, 0.0, 0.0, shade * 0.42 * on);
  if (on > 0.0 && gone < 0.0) {
    vec2 uv = (at - room.xy) / (uSize - room.xy - room.zw);
    // Heat makes the paper buckle just before it goes.
    float near = exp(gone / 34.0) * uLit;
    vec2 warp = (vec2(noise(at * 0.03), noise(at * 0.03 + 9.0)) - 0.5) * near * 0.05;
    vec3 ink = texture(uSheet, vec2(uv.x, 1.0 - uv.y) + warp).rgb;
    float fibre = noise(at * vec2(0.9, 0.35)) * 0.5 + noise(at * 1.4) * 0.5;
    ink *= 0.965 + fibre * 0.05;
    float bump = (noise(at * 0.035 + 3.0) - noise(at * 0.035 + vec2(3.12, 2.9))) * near;
    ink *= 1.0 + bump * 2.6;
    // Yellowed, then brown, then charcoal.
    float g = gone - (fbm(at * 0.05) - 0.5) * 26.0 * uLit;
    ink = mix(ink, ink * vec3(0.86, 0.62, 0.36), smoothstep(-105.0, -34.0, g) * uLit);
    ink = mix(ink, vec3(0.19, 0.09, 0.04), smoothstep(-44.0, -14.0, g) * uLit);
    ink = mix(ink, vec3(0.03, 0.025, 0.025), smoothstep(-19.0, -7.0, g) * uLit);
    // The line of embers eating into it.
    float glow = exp(-abs(gone + 2.5) / 2.6) * (0.5 + 0.9 * noise(at * 0.12 + vec2(0.0, uTime * 2.2)));
    glow += 0.42 * exp(-abs(gone + 7.0) / 5.0) * smoothstep(0.52, 0.78, noise(at * 0.28 - uTime * 0.8));
    ink = ink + heat(glow * 0.95) * uLit * step(0.02, glow);
    // Firelight on the paper around it.
    ink += vec3(1.0, 0.42, 0.1) * 0.24 * exp(gone / 70.0) * uLit * (0.8 + 0.2 * sin(uTime * 17.0 + at.x * 0.02));
    c = mix(c, vec4(ink, 1.0), on);
  }
  if (uLit > 0.5) {
    // Flames stand on the burning edge: look down from here for one, nearer ones burn hotter.
    float fire = 0.0;
    vec2 sway = vec2((fbm(at * vec2(0.02, 0.011) + vec2(0.0, -uTime * 1.9)) - 0.5) * 62.0, 0.0);
    float jitter = hash(gl_FragCoord.xy + fract(uTime) * 60.0);
    for (float i = 0.0; i < 16.0; i++) {
      float up = (i + jitter) * 4.9;
      vec2 p = at - vec2(0.0, up) + sway * up / 64.0;
      float edge = front - reach(p);
      fire += smoothstep(15.0, 0.0, abs(edge + 2.0)) * step(sheet(p), 0.0) * (1.0 - (i + jitter) / 16.0) * 0.5;
    }
    float tongue = fbm(at * vec2(0.045, 0.02) + vec2(3.0, -uTime * 2.7));
    fire = smoothstep(0.3, 1.9, fire * (0.15 + tongue * 1.7));
    fire *= smoothstep(uSize.y, uSize.y - 40.0, at.y) * smoothstep(0.0, 12.0, min(at.x, uSize.x - at.x));
    vec3 flame = mix(vec3(0.95, 0.22, 0.03), vec3(1.0, 0.72, 0.2), smoothstep(0.15, 0.65, fire));
    flame = mix(flame, vec3(1.0, 0.96, 0.78), smoothstep(0.75, 1.1, fire));
    float fa = fire * 0.94;
    c = vec4(flame * fa + c.rgb * c.a * (1.0 - fa), fa + c.a * (1.0 - fa));
    // Sparks and flakes of ash ride the hot air.
    for (float k = 0.0; k < 3.0; k++) {
      float cell = 34.0 + k * 19.0, rise = uTime * (70.0 + k * 34.0);
      vec2 q = at + vec2(sin(at.y * 0.02 + uTime * 1.6 + k * 2.0) * 15.0, -rise);
      vec2 id = floor(q / cell), r = hash2(id + k * 31.0);
      vec2 mid = (id + 0.25 + r * 0.5) * cell, home = mid + vec2(0.0, rise);
      float d = length(q - mid);
      // Only over places where the edge burned a moment ago.
      float since = front - reach(home - vec2(0.0, 46.0 + 40.0 * r.y));
      float live = smoothstep(-20.0, 10.0, since) * smoothstep(170.0, 40.0, since) * step(hash(id + 3.3), 0.5) * smoothstep(uSize.y, uSize.y - 70.0, at.y);
      float spark = smoothstep(1.9 - k * 0.3, 0.3, d) * live * (0.5 + 0.5 * sin(uTime * 23.0 + r.x * 40.0));
      vec3 hot = vec3(1.0, 0.55, 0.16);
      c = vec4(mix(c.rgb, hot * spark, spark), max(c.a, spark));
      float flake = smoothstep(2.6, 1.4, length((q - mid) * vec2(1.0, 1.7) + 7.0)) * live * step(0.6, r.x) * 0.8;
      c = vec4(c.rgb * (1.0 - flake) + vec3(0.1) * flake, max(c.a, flake));
    }
  } else c *= on;
  color = vec4(clamp(c.rgb, 0.0, 1.0), clamp(c.a, 0.0, 1.0));
}`;

type Fire = { x: number; y: number } | null;

const burn =
  (sheet: { heading: string; text: string; src: string; paper: keyof typeof papers }, duration: number, fire: LiveValue<Fire>, done: () => void): SceneSetup =>
  (canvas, root, redraw) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    const mapper = createPass(canvas, shaderInputs + map);
    if (!pass || !mapper || !canDrawFloat(pass.gl)) return null;
    const { gl } = pass;
    let paths: Target | null = null;
    let mapped = "";
    const print = gl.createTexture();
    let picture: HTMLImageElement | null = null;
    let built = "";
    let burned = 0;
    let told = false;
    if (sheet.src)
      loadImage(sheet.src).then((image) => {
        picture = image;
        built = "";
        redraw();
      }, () => {});

    const typeset = (w: number, h: number, dpr: number, font: string) => {
      const c = Object.assign(document.createElement("canvas"), { width: Math.round(w * dpr), height: Math.round(h * dpr) });
      const pen = c.getContext("2d")!;
      const [ground, ink] = papers[sheet.paper];
      pen.scale(dpr, dpr);
      pen.fillStyle = ground;
      pen.fillRect(0, 0, w, h);
      if (picture) drawCover(pen, picture, 0, 0, w, h);
      else if (!sheet.src) {
        pen.fillStyle = ink;
        pen.textAlign = "center";
        const wrap = (text: string, size: number, weight: number, room: number) => {
          pen.font = `${weight} ${size}px ${font}`;
          const lines: string[] = [];
          for (const word of text.split(/\s+/)) {
            const last = lines.at(-1);
            if (last && pen.measureText(`${last} ${word}`).width < room) lines[lines.length - 1] = `${last} ${word}`;
            else if (word) lines.push(word);
          }
          return lines;
        };
        const room = Math.min(w - 48, 440);
        let size = Math.min(44, w / 8.5);
        while (size > 16 && wrap(sheet.heading, size, 700, room).some((l) => pen.measureText(l).width > room)) size -= 2;
        const top = wrap(sheet.heading, size, 700, room);
        const body = wrap(sheet.text, 16, 400, Math.min(room, 340));
        let y = h / 2 - (top.length * size * 1.1 + (body.length ? 14 + body.length * 25 : 0)) / 2 + size * 0.85;
        pen.font = `700 ${size}px ${font}`;
        for (const line of top) {
          pen.fillText(line, w / 2, y);
          y += size * 1.1;
        }
        y += 14 - size * 0.85 + 16;
        pen.font = `400 16px ${font}`;
        for (const line of body) {
          pen.fillText(line, w / 2, y);
          y += 25;
        }
      }
      gl.bindTexture(gl.TEXTURE_2D, print);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    return {
      draw(f) {
        const key = `${f.width}x${f.height} ${f.dpr} ${f.font}`;
        if (key !== built) {
          built = key;
          typeset(f.width - SIDE * 2, f.height - SIDE - TOP, f.dpr, f.font);
        }
        const from = fire.get();
        if (from) burned = f.still ? 1 : Math.min(1, burned + f.dt / duration);
        if (burned >= 1) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          if (!told) done();
          told = true;
          return;
        }
        const route = `${key} ${from?.x} ${from?.y}`;
        if (route !== mapped) {
          mapped = route;
          if (paths) freeTarget(gl, paths);
          paths = createTarget(gl, Math.round(f.width), Math.round(f.height));
          mapper.use(paths, { uFrom: from ? [from.x, f.height - from.y] : [-999, -999] });
          mapper.fill();
        }
        pass.use(
          null,
          {
            uSize: [f.width, f.height],
            uDpr: f.dpr,
            uTime: f.time,
            // A match takes a moment to catch.
            uBurn: burned ** 1.25,
            uLit: from ? 1 : 0,
            uFar: Math.hypot(Math.max(from?.x ?? 0, f.width - (from?.x ?? 0)), Math.max(from?.y ?? 0, f.height - (from?.y ?? 0))) * 1.04 + 190,
          },
          { uSheet: print, uReach: paths!.texture },
        );
        pass.fill();
      },
      dispose: pass.dispose,
    };
  };

export function BurnAway({ heading = "", text = "", src = "", paper = "white", duration = 6, onBurned, burnLabel = "Burn it", children, className }: BurnAwayProps) {
  const [state, setState] = React.useState<"whole" | "burning" | "gone">("whole");
  const [fire] = React.useState(() => liveValue<Fire>(null));
  const root = React.useRef<HTMLDivElement>(null);
  const behind = React.useRef<HTMLDivElement>(null);
  const finish = React.useEffectEvent(() => {
    // Focus was on the button, which is gone now, so hand it to what the paper was hiding.
    if (root.current?.contains(document.activeElement)) behind.current?.focus();
    setState("gone");
    onBurned?.();
  });
  const [done] = React.useState(() => liveValue(() => {}));
  React.useEffect(() => done.set(() => finish()), [done]);
  const setup = React.useMemo(() => burn({ heading, text, src, paper }, duration, fire, () => done.get()()), [heading, text, src, paper, duration, fire, done]);

  const light = (x: number, y: number) => {
    if (fire.get()) return;
    fire.set({ x, y });
    setState("burning");
  };

  return (
    <div ref={root} className={cn("relative w-full", className)}>
      <div ref={behind} tabIndex={-1} inert={state === "whole"} aria-hidden={state === "whole"} className="outline-none">
        {children}
      </div>
      {state !== "gone" && (
        <Scene
          setup={setup}
          maxDpr={2}
          pauseButton={false}
          fallback={<div className="absolute inset-x-[16px] bottom-[16px] top-[96px] rounded-ui bg-surface-2" />}
          // The flames need more room than the paper.
          className="pointer-events-none absolute! -inset-x-[16px] -bottom-[16px] -top-[96px] z-10 rounded-none!"
        >
          {state === "whole" && (
            <button
              type="button"
              onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                const k = e.currentTarget.offsetWidth / (box.width || 1);
                // Keys have no position: light the bottom corner, where anyone would hold a match.
                const [x, y] = e.detail ? [(e.clientX - box.left) * k, (e.clientY - box.top) * k] : [e.currentTarget.offsetWidth * 0.18, e.currentTarget.offsetHeight * 0.94];
                light(x + SIDE, y + TOP);
              }}
              className="pointer-events-auto absolute inset-x-[16px] bottom-[16px] top-[96px] cursor-pointer rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="sr-only">
                {[heading, text].filter(Boolean).join(". ")} {burnLabel}
              </span>
            </button>
          )}
        </Scene>
      )}
    </div>
  );
}
