"use client";
/**
 * DayToNight: a mountain lake that goes from bright day through sunset to a starry night as you scroll.
 *
 * Use when: a story has a beginning and an end of day, such as travel, hospitality, sleep, energy or "while you sleep" products.
 *
 * Usage:
 * ```tsx
 * <DayToNight
 *   title="It works while you don't"
 *   moments={[
 *     { at: 0, time: "2:00 PM", text: "Bookings come in." },
 *     { at: 0.45, time: "7:40 PM", text: "Replies go out." },
 *     { at: 0.8, time: "11:15 PM", text: "Tomorrow is already planned." },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";

export type DayMoment = {
  /** Scroll progress from 0 to 1 when this moment takes over. Night falls at about 0.65. */
  at: number;
  time: string;
  text: string;
};

export type DayToNightProps = {
  title: string;
  as?: "h1" | "h2" | "h3";
  /** Two to five moments through the day, earliest first. */
  moments: DayMoment[];
  /** Buttons or links under the moments. */
  actions?: React.ReactNode;
  /** Time of day shown with reduced motion, from 0 (day) to 1 (night). */
  still?: number;
  /** How long the day lasts, in screen heights. */
  screens?: number;
  className?: string;
};

const fragment = `
uniform vec2 uView, uLean; uniform float uDpr, uDay, uTime;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(127.34, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
/** Picks one of four colours by time of day: noon, golden hour, dusk, night. */
vec3 hour(vec3 a, vec3 b, vec3 c, vec3 d) {
  return mix(mix(mix(a, b, smoothstep(0.08, 0.4, uDay)), c, smoothstep(0.4, 0.62, uDay)), d, smoothstep(0.6, 0.82, uDay));
}
const float SHORE = 0.3;
// On narrow screens the text fills the width, so the sun and moon keep to the right edge while they are level with it.
float narrow(float wide) { return smoothstep(1.75, 1.35, wide); }
vec2 sunAt(float wide) {
  float x = mix(wide * mix(0.91, 0.72, uDay), mix(wide + 0.025, wide * 0.72, smoothstep(0.38, 0.6, uDay)), narrow(wide));
  return vec2(x, mix(0.86, 0.18, smoothstep(0.0, 0.62, uDay)));
}
vec2 moonAt(float wide) {
  float n = narrow(wide);
  float x = wide * 0.86 + n * (wide * 0.14 + 0.02) * smoothstep(1.0, 0.9, uDay);
  return vec2(x, mix(0.2, mix(0.84, 0.94, n), smoothstep(0.62, 1.0, uDay)));
}

/** Everything above the water line. p.y runs from 0 at the bottom to 1 at the top. */
vec3 land(vec2 p, float wide) {
  vec3 high = hour(vec3(0.055, 0.25, 0.52), vec3(0.13, 0.14, 0.36), vec3(0.05, 0.05, 0.19), vec3(0.008, 0.014, 0.05));
  vec3 low = hour(vec3(0.6, 0.84, 0.96), vec3(1.0, 0.56, 0.26), vec3(0.72, 0.26, 0.34), vec3(0.05, 0.09, 0.2));
  vec3 glow = hour(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.68, 0.32), vec3(1.0, 0.36, 0.26), vec3(0.55, 0.68, 0.95));
  vec2 sun = sunAt(wide), moon = moonAt(wide);
  float night = smoothstep(0.55, 0.8, uDay);
  vec2 q = p - uLean * 0.01;
  // Six ridges, nearest first: whatever is hidden behind one is never worked out.
  vec3 c;
  bool open = true;
  vec3 near = hour(vec3(0.06, 0.19, 0.12), vec3(0.1, 0.05, 0.08), vec3(0.035, 0.022, 0.06), vec3(0.006, 0.01, 0.022));
  for (int i = 5; i >= 0; i--) {
    float f = float(i) / 5.0, x = q.x - uLean.x * (0.01 + f * 0.03) + f * 11.7;
    float size = mix(0.3, 0.07, pow(f, 0.7));
    float freq = mix(1.5, 3.4, f);
    float peak = 1.0 - abs(fbm(vec2(x * freq, f * 40.0)) * 2.0 - 1.0);
    float top = SHORE + size * (peak * 1.15 - 0.28) + size * 0.16 * (fbm(vec2(x * freq * 7.0, f * 9.0)) - 0.5);
    // Pines along the two nearest banks.
    if (i > 3) {
      float dense = i == 4 ? 85.0 : 46.0, tx = x * dense, id2 = floor(tx);
      float tall = (0.35 + 0.65 * hash(vec2(id2, f))) * (i == 4 ? 0.028 : 0.055);
      float side = abs(fract(tx) - 0.5) * 2.0;
      float up2 = 1.0 - side; 
      top += tall * max(0.0, up2 + 0.12 * sin(up2 * 26.0)) * smoothstep(0.35, 0.55, noise(vec2(x * 3.0, f * 20.0)) + 0.12);
    }
    if (p.y > top) continue;
    float depth = top - p.y;
    float slope = fbm(vec2(x * freq * 5.0 + depth * 9.0, depth * 14.0 + f * 9.0)) - fbm(vec2(x * freq * 5.0 + depth * 9.0 + 0.35, depth * 14.0 + f * 9.0));
    vec3 body = mix(mix(low, high, 0.45), near, pow(f, 0.62) * 0.96 + 0.04);
    float face = clamp(0.5 + slope * 3.4, 0.0, 1.0);
    body *= mix(1.0, 0.55 + face * 0.75, 1.0 - f * 0.6);
    body += glow * smoothstep(0.5, 1.0, face) * (1.0 - f) * 0.2 * (1.0 - night * 0.75);
    if (i < 2) body = mix(body, mix(low, vec3(1.0), 0.6) * hour(vec3(1.0), vec3(1.0, 0.82, 0.72), vec3(0.62, 0.5, 0.66), vec3(0.16, 0.2, 0.32)) * (0.72 + face * 0.4), smoothstep(0.13, 0.19, top - SHORE + slope * 0.09 - depth * 0.55) * 0.9);
    // Mist settles in the valleys.
    body = mix(body, low, exp(-(p.y - SHORE) * mix(16.0, 60.0, f)) * (1.0 - f) * 0.7);
    body += glow * exp(-depth * 170.0) * 0.28 * (1.0 - f * 0.6) * exp(-abs(q.x - sun.x) * 2.2) * (1.0 - night);
    c = body;
    open = false;
    break;
  }
  if (open) {
    float up = clamp((p.y - SHORE) / (1.0 - SHORE), 0.0, 1.0);
    c = mix(low, high, pow(smoothstep(0.0, 0.62, up), 0.75));
    float toSun = length(q - sun);
    c += glow * (exp(-toSun * 5.0) * 0.35 * smoothstep(0.98, 0.7, p.y) + exp(-toSun * 26.0) * 0.5) * (1.0 - night);
    c = mix(c, vec3(1.0, 0.95, 0.82), smoothstep(0.05, 0.046, toSun) * (1.0 - night));

    if (night > 0.0) {
      vec2 s = q * 58.0; vec2 id = floor(s); float h = hash(id);
      float star = smoothstep(0.09 + 0.1 * hash(id + 3.0), 0.0, length(fract(s) - 0.2 - 0.6 * vec2(hash(id + 7.0), hash(id + 9.0))));
      c += star * step(0.72, h) * (0.55 + 0.45 * sin(uTime * (1.0 + h * 2.0) + h * 90.0)) * night * smoothstep(0.1, 0.5, up) * (0.4 + h);
      float band = fbm(vec2(q.x * 2.0 + q.y * 1.6, q.y * 3.0 - q.x * 1.2) + 4.0);
      c += vec3(0.16, 0.18, 0.34) * smoothstep(0.42, 0.8, band) * smoothstep(0.5, 0.0, abs(q.y - 0.95 + (q.x - wide * 0.45) * 0.35)) * night * 0.7;
      float m = length(q - moon);
      c += vec3(0.5, 0.6, 0.85) * exp(-m * 9.0) * 0.32 * night;
      float face = smoothstep(0.044, 0.041, m) * night;
      c = mix(c, vec3(0.93, 0.94, 0.9) * (0.82 + 0.2 * noise(q * 60.0)), face * smoothstep(-0.03, 0.035, length(q - moon - vec2(-0.022, 0.012)) - 0.012));
    }
    // Clouds, lit from the sun's side.
    vec2 k = vec2(q.x * 1.5 + uTime * 0.006 + uDay * 0.4, q.y * 5.0);
    float cloud = smoothstep(0.52, 0.86, fbm(k + 9.0)) * smoothstep(0.02, 0.2, up) * smoothstep(0.62, 0.3, up);
    float edge = clamp(fbm(k + 9.0) - fbm(k + 9.0 + (sun - q) * vec2(0.25, 0.6)), 0.0, 1.0);
    c = mix(c, mix(low, high, 0.35) * 0.9 + glow * (0.22 + edge * 2.2) * (1.0 - night * 0.8), cloud * 0.75);
  }
  // A cabin on the bank. Its windows light up at dusk.
  float unit = 0.05;
  vec2 b = (p - vec2(wide * 0.24 + uLean.x * -0.04, SHORE)) / unit;
  float lamp = smoothstep(0.42, 0.58, uDay);
  if (abs(b.x) < 1.35 && b.y < 2.1 && b.y > 0.0) {
    float wall = step(abs(b.x), 1.0) * step(b.y, 1.0);
    float roof = step(abs(b.x), 1.32 * (1.95 - b.y) / 0.98) * step(0.92, b.y) * step(b.y, 1.95);
    float chimney = step(abs(b.x - 0.62), 0.12) * step(b.y, 1.9);
    vec3 wood = near * 1.5 + hour(vec3(0.2, 0.1, 0.05), vec3(0.16, 0.06, 0.03), vec3(0.03), vec3(0.008));
    c = mix(c, near * 0.8 + hour(vec3(0.07), vec3(0.06, 0.03, 0.02), vec3(0.012), vec3(0.003)), max(roof, chimney));
    c = mix(c, wood * (0.85 + 0.15 * step(0.5, fract(b.y * 7.0))), wall * (1.0 - roof));
    vec2 pane = vec2(abs(abs(b.x) - 0.48), abs(b.y - 0.5));
    float glass = step(pane.x, 0.24) * step(pane.y, 0.24) * step(0.03, pane.x) ;
    c = mix(c, mix(low * 0.45, vec3(1.0, 0.72, 0.32), lamp), glass);
  }
  c += vec3(1.0, 0.55, 0.2) * exp(-length((b - vec2(0.0, 0.5)) * vec2(0.8, 1.0)) * 1.1) * lamp * 0.42;
  return c;
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr / uView.y;
  float wide = uView.x / uView.y;
  vec3 c;
  if (p.y >= SHORE) c = land(p, wide);
  else {
    // Water: the view above upside down, broken up by ripples that grow towards the viewer.
    float d = SHORE - p.y, far = 0.04 / (d + 0.02);
    float wave = noise(vec2(p.x * 9.0 * far + uTime * 0.12, d * 160.0 * far - uTime * 0.7)) - 0.5;
    wave += (noise(vec2(p.x * 26.0 * far - uTime * 0.2, d * 420.0 * far + uTime)) - 0.5) * 0.5;
    vec2 m = vec2(p.x + wave * d * 0.22, SHORE + d * 1.12 + abs(wave) * d * 0.35);
    c = land(m, wide);
    vec3 deep = hour(vec3(0.04, 0.24, 0.34), vec3(0.08, 0.06, 0.16), vec3(0.03, 0.02, 0.08), vec3(0.004, 0.008, 0.024));
    c = mix(c, deep, 0.18 + 0.5 * smoothstep(0.0, SHORE, d));
    vec3 glow = hour(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.68, 0.32), vec3(1.0, 0.36, 0.26), vec3(0.6, 0.7, 0.95));
    float lane = abs(p.x - (uDay < 0.6 ? sunAt(wide).x : moonAt(wide).x)) / (0.03 + d * 0.35);
    c += glow * exp(-lane * lane) * smoothstep(0.1, 0.42, wave + 0.12) * 0.75 * (uDay < 0.6 ? smoothstep(0.62, 0.45, uDay) : smoothstep(0.66, 0.9, uDay) * 0.6);
    c = mix(c, c * 0.35, smoothstep(0.006, 0.0, d));
  }
  // Fireflies by the bank once it is dark.
  float dark = smoothstep(0.7, 0.9, uDay);
  if (dark > 0.0 && p.y < SHORE + 0.16)
    for (int i = 0; i < 9; i++) {
      float n = float(i);
      vec2 at = vec2(wide * (0.06 + 0.42 * hash(vec2(n, 2.0))) + sin(uTime * 0.3 + n * 2.4) * 0.03, SHORE + 0.015 + 0.09 * hash(vec2(n, 5.0)) + sin(uTime * 0.5 + n) * 0.012);
      c += vec3(1.0, 0.85, 0.35) * exp(-length(p - at) * 260.0) * dark * max(0.0, sin(uTime * 0.9 + n * 1.9));
    }
  c *= 1.0 - 0.25 * pow(length(p / vec2(wide, 1.0) - 0.5) * 1.25, 3.0);
  c = pow(max(c, 0.0), vec3(0.8));
  color = vec4(c + (hash(gl_FragCoord.xy) - 0.5) * 0.012, 1.0);
}`;

const lake = (day: { current: number; redraw: () => void }): SceneSetup => (canvas, _root, redraw) => {
  const made = createProgram(canvas, fullScreenVertex, fragment);
  if (!made) return null;
  const { gl, set, dispose } = made;
  day.redraw = redraw;
  return {
    draw(f) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      set("uView", [f.width, f.height]);
      set("uDpr", f.dpr);
      set("uDay", day.current);
      set("uTime", f.time);
      const over = f.still ? 0 : f.pointer.over;
      set("uLean", [(f.pointer.x / f.width - 0.5) * over, (0.5 - f.pointer.y / f.height) * over]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      day.redraw = () => {};
      dispose();
    },
  };
};

export function DayToNight({ title, as: Heading = "h2", moments, actions, still = 0.42, screens = 4, className }: DayToNightProps) {
  const ref = React.useRef<HTMLElement>(null);
  const [day] = React.useState(() => ({ current: 0, redraw: () => {} }));
  const setup = React.useMemo(() => lake(day), [day]);
  const [shown, setShown] = React.useState(0);

  useScrollScene(ref, {
    rest: still,
    onProgress: (p) => {
      // eslint-disable-next-line react-hooks/immutability -- a value for the canvas to read, never rendered
      day.current = p;
      day.redraw();
      setShown(Math.max(0, moments.findLastIndex((m) => m.at <= p)));
    },
  });

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <Scene
        setup={setup}
        maxDpr={1.25}
        fallback={<div className="size-full bg-[linear-gradient(#0e2f66,#4b7fa8_55%,#0c3346)]" />}
        className="@container sticky! top-0 h-[var(--scroll-view,100svh)] overflow-clip rounded-none! motion-reduce:relative!"
      >
        {/* White on purpose: the sky behind it stays deep enough for white text at every hour. */}
        <div className="flex min-h-[58%] flex-col items-center justify-center gap-[clamp(0.5rem,2cqi,1rem)] bg-[radial-gradient(115%_54%_at_50%_56%,rgb(3_12_40/0.56),transparent)] @2xl:bg-[radial-gradient(56%_52%_at_50%_54%,rgb(3_12_40/0.5),transparent)] px-5 text-center text-white">
          <Heading className="display max-w-4xl text-[clamp(1.75rem,0.4rem+6.4cqi,4.5rem)] text-balance [text-shadow:0_1px_24px_rgb(0_10_40/0.35)]">{title}</Heading>
          <ol className="grid w-full motion-reduce:flex motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-10 motion-reduce:gap-y-2.5 @2xl:motion-reduce:gap-y-3">
            {moments.map((m, i) => (
              <li
                key={m.time}
                className={cn(
                  "col-start-1 row-start-1 transition-[opacity,transform] duration-500 [text-shadow:0_1px_12px_rgb(0_10_40/0.5)] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none",
                  i !== shown && "opacity-0",
                  i < shown && "-translate-y-4",
                  i > shown && "translate-y-4",
                )}
              >
                <p className="text-sm font-medium tabular-nums">{m.time}</p>
                <p className="mt-1 text-sm leading-normal text-pretty @2xl:leading-relaxed @2xl:text-lg">{m.text}</p>
              </li>
            ))}
          </ol>
          {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
        </div>
      </Scene>
    </section>
  );
}
