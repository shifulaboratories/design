"use client";
/**
 * FrostOver: ice that grows over anything you put inside it. Fern-shaped crystals creep in from the
 * edges, the warmth of a cursor or finger melts them, and they grow back when it leaves.
 *
 * Use when: something is paused, locked, sold out or not out yet, and a grey overlay would be dull.
 *
 * Usage:
 * ```tsx
 * <FrostOver frozen={plan.paused}>
 *   <PlanCard plan={plan} />
 * </FrostOver>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, seeded, type LiveValue, type SceneSetup } from "@/lib/scene";
import { canDrawFloat, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";
import { sketch } from "@/lib/shapes";

export type FrostOverProps = {
  /** Set to false to thaw it. */
  frozen?: boolean;
  /** How far the ice reaches, from a thin rim at 0.2 to all the way over at 1. */
  coverage?: number;
  /** Seconds for the ice to grow. */
  duration?: number;
  /** Let the cursor and touch melt it. */
  melt?: boolean;
  /** Any content. It stays readable and usable where the ice doesn't reach. */
  children: React.ReactNode;
  className?: string;
};

/**
 * Draws the crystals once: red is when each bit of ice appears, green is how thick it is. Every fern
 * starts at an edge, bends slowly and throws off branches at sixty degrees, like water does.
 */
function crystals(width: number, height: number) {
  const scale = Math.min(1.5, 900 / Math.max(width, height));
  const ctx = sketch(Math.round(width * scale), Math.round(height * scale));
  const random = seeded(23);
  const reach = Math.hypot(width, height) / 2;
  type Twig = { x: number; y: number; angle: number; long: number; wide: number; at: number; level: number };
  const queue: Twig[] = [];
  const rim = 2 * (width + height);
  for (let d = random() * 20; d < rim; d += 14 + random() * 40) {
    const [x, y, angle] =
      d < width ? [d, 0, Math.PI / 2] : d < width + height ? [width, d - width, Math.PI] : d < 2 * width + height ? [d - width - height, height, -Math.PI / 2] : [0, d - 2 * width - height, 0];
    const big = random();
    queue.push({ x, y, angle: angle + (random() - 0.5) * 1.5, long: (0.1 + big ** 3 * 1.05) * reach, wide: 0.8 + big * 1.8, at: random() * 0.12, level: 0 });
  }
  const strokes: { x0: number; y0: number; x1: number; y1: number; wide: number; at: number; thick: number }[] = [];
  while (queue.length && strokes.length < 60000) {
    const t = queue.shift()!;
    let { x, y, angle } = t;
    const step = 5;
    const bend = (random() - 0.5) * (t.level ? 0.02 : 0.035);
    for (let run = 0, i = 0; run < t.long; run += step, i++) {
      const left = 1 - run / t.long;
      angle += bend + (random() - 0.5) * 0.05;
      const [nx, ny] = [x + Math.cos(angle) * step, y + Math.sin(angle) * step];
      const at = t.at + (step / reach) * (t.level ? 0.95 : 0.7);
      strokes.push({ x0: x, y0: y, x1: nx, y1: ny, wide: Math.max(0.5, t.wide * (0.35 + left * 0.65)), at, thick: 0.55 + 0.45 * left - t.level * 0.12 });
      [x, y, t.at] = [nx, ny, at];
      if (t.level < 2 && i % (t.level ? 3 : 2) === 0)
        for (const side of [-1, 1])
          if (random() < 0.86) {
            const long = t.level ? 5 + random() * 8 : Math.min(t.long * 0.42, 74) * (0.25 + left * 0.75) * (0.6 + random() * 0.4);
            if (long > 4) queue.push({ x, y, angle: angle + side * (1.0 + random() * 0.08), long, wide: t.wide * 0.55, at: at + 0.004, level: t.level + 1 });
          }
      if (x < -20 || y < -20 || x > width + 20 || y > height + 20) break;
    }
  }
  // Late ice first, so the early, thick stems end up on top.
  strokes.sort((a, b) => a.thick - b.thick);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = "round";
  for (const s of strokes) {
    ctx.strokeStyle = `rgb(${Math.min(255, Math.round(s.at * 200))} ${Math.round(Math.max(0.15, s.thick) * 255)} 0)`;
    ctx.lineWidth = s.wide;
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.lineTo(s.x1, s.y1);
    ctx.stroke();
  }
  return ctx.canvas;
}

const warmth = `
uniform sampler2D uA; uniform vec4 uLine; uniform float uStep, uHand;
void main() {
  vec2 cell = 1.0 / uSize, uv = gl_FragCoord.xy * cell, k = vec2(uDpr, 1.0);
  float heat = texture(uA, uv).r;
  float round_ = (texture(uA, uv + vec2(cell.x, 0)).r + texture(uA, uv - vec2(cell.x, 0)).r + texture(uA, uv + vec2(0, cell.y)).r + texture(uA, uv - vec2(0, cell.y)).r) * 0.25;
  heat = mix(heat, round_, 0.2) * exp(-uStep * 0.34);
  vec2 p = (uv - uLine.xy) * k, d = (uLine.zw - uLine.xy) * k;
  p -= d * clamp(dot(p, d) / max(dot(d, d), 1e-8), 0.0, 1.0);
  heat += exp(-dot(p, p) / 0.013) * uStep * uHand * (1.35 - heat) * 5.0;
  color = vec4(heat, 0.0, 0.0, 1.0);
}`;

const ice = `
uniform sampler2D uCrystals, uHeat; uniform float uGrown, uReach;
/** Thickness of the ice at a point, after growth and warmth. */
float thick(vec2 uv) {
  vec4 c = texture(uCrystals, vec2(uv.x, 1.0 - uv.y));
  float heat = texture(uHeat, uv).r;
  vec2 at = uv * uSize;
  float rim = min(min(at.x, uSize.x - at.x), min(at.y, uSize.y - at.y)) / (0.5 * min(uSize.x, uSize.y));
  float rough = fbm(at * 0.02) - 0.5;
  // Thin ice between the ferns follows them in from the edge.
  float front = uGrown * uReach;
  float sheet = smoothstep(0.0, 0.5, front * 1.25 - rim * 0.95 + rough * 0.45 - heat * 1.5);
  float when = c.r * 255.0 / 200.0;
  float fern = c.a * c.g * smoothstep(0.0, 0.07, front * 1.3 - when - heat * 1.4) * smoothstep(0.0, 0.3, front * 1.25 - rim * 0.95 + rough * 1.1 - heat);
  float needles = pow(noise(turn(0.5) * at * vec2(0.07, 0.4)) * 0.5 + noise(turn(-0.7) * at * vec2(0.06, 0.45)) * 0.5, 1.6);
  return fern * 0.85 + sheet * (0.16 + needles * 0.42);
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, uv = at / uSize, e = 0.9 / uSize;
  float h = thick(uv);
  if (h < 0.004) { color = vec4(0.0); return; }
  vec2 slope = vec2(thick(uv + vec2(e.x, 0)) - thick(uv - vec2(e.x, 0)), thick(uv + vec2(0, e.y)) - thick(uv - vec2(0, e.y)));
  vec3 n = normalize(vec3(-slope * 1.5, 1.0));
  vec3 light = normalize(vec3(mix(vec2(-0.5, 0.7), (uPointer - at) / uSize.y * 1.4, uOver * 0.7), 0.75));
  float lit = dot(n, light);
  float glint = pow(max(dot(reflect(-light, n), vec3(0, 0, 1)), 0.0), 22.0);
  // Single facets catch the light as it moves.
  float flash = step(0.988, hash(floor(at / 1.7))) * pow(max(0.0, sin(hash(floor(at / 1.7) + 4.0) * 40.0 + uTime * 0.9 + (light.x + light.y) * 9.0)), 12.0) * smoothstep(0.2, 0.5, h);
  vec3 deep = mix(vec3(0.42, 0.62, 0.8), uAccent, 0.06), pale = vec3(0.95, 0.985, 1.0);
  vec3 c = mix(deep, pale, clamp(0.3 + lit * 0.42 + h * 0.4 + slope.y * 0.5, 0.0, 1.0));
  // On a white page ice shows by its shadows, on a dark one by its light.
  if (uDark < 0.5) c = mix(vec3(0.38, 0.57, 0.76), c, clamp(0.55 + (lit - 0.72) * 2.4 + h * 0.25, 0.0, 1.0));
  float a = clamp(h * mix(1.25, 1.05, uDark), 0.0, 0.94);
  c += glint * 0.35 + flash * 0.9;
  // Meltwater: clear, with a bright lip where the ice ends.
  float heat = texture(uHeat, uv).r;
  float wet = smoothstep(0.12, 0.3, heat) * smoothstep(0.02, 0.1, h) * smoothstep(0.35, 0.1, h);
  c = mix(c, vec3(1.0), wet * 0.5);
  color = vec4(clamp(c, 0.0, 1.0) * a, a);
}`;

const freeze =
  (frozen: LiveValue<boolean>, coverage: number, duration: number, melt: boolean): SceneSetup =>
  (canvas, root) => {
    const heater = createPass(canvas, shaderInputs + warmth);
    const show = createPass(canvas, shaderInputs + ice);
    if (!heater || !show || !canDrawFloat(show.gl)) return null;
    const { gl } = show;
    const picture = gl.createTexture();
    let heat: Target[] = [];
    let built = "";
    let grown = 0;
    let hand: number[] | null = null;
    const touch = { x: 0, y: 0, on: 0 };
    // A finger that is scrolling past still warms the ice.
    const events = new AbortController();
    const feel = (e: TouchEvent) => {
      const box = root.getBoundingClientRect();
      Object.assign(touch, { x: (e.touches[0].clientX - box.left) / box.width, y: 1 - (e.touches[0].clientY - box.top) / box.height, on: 1 });
    };
    root.addEventListener("touchstart", feel, { passive: true, signal: events.signal });
    root.addEventListener("touchmove", feel, { passive: true, signal: events.signal });
    for (const end of ["touchend", "touchcancel"] as const) root.addEventListener(end, () => void (touch.on = 0), { signal: events.signal });

    return {
      draw(f) {
        const size = `${Math.round(f.width / 8)}x${Math.round(f.height / 8)}`;
        if (size !== built) {
          built = size;
          heat.forEach((t) => freeTarget(gl, t));
          const tall = Math.round(Math.min(120, 120 * Math.sqrt(f.height / f.width)));
          heat = [0, 1].map(() => createTarget(gl, Math.round((tall * f.width) / f.height), tall));
          gl.bindTexture(gl.TEXTURE_2D, picture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, crystals(f.width, f.height));
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        const goal = frozen.get() ? 1 : 0;
        // It creeps when it freezes and lets go quickly.
        if (f.still) grown = goal;
        else grown = goal > grown ? Math.min(goal, grown + f.dt / duration) : Math.max(goal, grown - f.dt / 1.1);
        if (f.dt) {
          const on = melt && (touch.on || f.pointer.inside);
          const at = touch.on ? [touch.x, touch.y] : [f.pointer.x / f.width, 1 - f.pointer.y / f.height];
          heater.use(heat[1], { uSize: [heat[1].width, heat[1].height], uDpr: f.width / f.height, uLine: [...(hand ?? at), ...at], uStep: f.dt, uHand: on ? 1 : 0 }, { uA: heat[0].texture });
          heater.fill();
          heat.reverse();
          hand = on ? at : null;
        }
        const [ink, paper] = [f.colors.foreground.rgb, f.colors.surface.rgb].map((c) => c[0] + c[1] + c[2]);
        show.use(
          null,
          {
            uSize: [f.width, f.height],
            uDpr: f.dpr,
            uTime: f.time,
            uPointer: [f.pointer.x, f.height - f.pointer.y],
            uOver: f.still ? 0 : f.pointer.over,
            uDark: ink > paper ? 1 : 0,
            uAccent: f.colors.accent.rgb,
            // Fast at first, then slower as it runs out of cold edge.
            uGrown: 1 - (1 - grown) ** 1.25,
            uReach: 0.1 + coverage * 0.85,
          },
          { uCrystals: picture, uHeat: heat[0].texture },
        );
        show.fill();
      },
      dispose() {
        events.abort();
        show.dispose();
      },
    };
  };

export function FrostOver({ frozen = true, coverage = 0.6, duration = 4, melt = true, children, className }: FrostOverProps) {
  const [cold] = React.useState(() => liveValue(frozen));
  React.useEffect(() => cold.set(frozen), [cold, frozen]);
  const setup = React.useMemo(() => freeze(cold, coverage, duration, melt), [cold, coverage, duration, melt]);
  return (
    <Scene
      setup={setup}
      maxDpr={2}
      pauseButton={false}
      // The ice lies over the content, but never catches clicks.
      className={cn("[&>[aria-hidden]]:pointer-events-none [&>[aria-hidden]]:z-10!", className)}
    >
      {children}
    </Scene>
  );
}
