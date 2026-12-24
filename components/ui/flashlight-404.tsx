"use client";
/**
 * Flashlight404: an error page in a dark room. The code stands on the floor as solid letters, and your cursor is the lamp that throws their long shadows. Click to leave a lamp behind.
 *
 * Use when: a page is missing or private and the dead end should be the part people screenshot.
 *
 * Usage:
 * ```tsx
 * <Flashlight404 title="Nobody turned the lights on here" description="This page moved or never existed." actions={[{ label: "Back home", href: "/" }]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { damp } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, mix, type SceneSetup } from "@/lib/scene";

export type Flashlight404Props = {
  /** Up to five characters look best. */
  code?: string;
  title?: string;
  description?: string;
  /** Links under the text. The first one is solid. */
  actions?: { label: string; href: string }[];
  className?: string;
};

const LAMPS = 4;

const fragment = `
uniform vec2 uSize; uniform float uDpr, uTall, uTextTop, uTime; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uGlow; uniform vec2 uCenter;
uniform sampler2D uField; out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Distance to the nearest letter, negative inside one. */
float field(vec2 p) { return texture(uField, p / uSize).r; }
vec2 slope(vec2 p) {
  const float e = 1.5;
  vec2 g = vec2(field(p + vec2(e, 0)) - field(p - vec2(e, 0)), field(p + vec2(0, e)) - field(p - vec2(0, e)));
  return g / max(length(g), 1e-3);
}
/** How much of a lamp reaches a point on the floor. The letters are lower than the lamp, so shadows end. */
float reach(vec2 p, vec2 lamp, float start) {
  vec2 to = lamp - p; float far = length(to), most = far * 0.8; to /= max(far, 1e-3);
  float clear = 1.0, t = start;
  for (int i = 0; i < 24; i++) {
    float d = field(p + to * t);
    // The lamp has some width, so edges blur with distance.
    clear = min(clear, d / (0.055 * t + 0.6));
    t += clamp(abs(d), 2.0, 200.0);
    if (clear < -1.0 || t > most) break;
  }
  clear = max(clear, -1.0);
  return 0.25 * (1.0 + clear) * (1.0 + clear) * (2.0 - clear);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  // Seen from above the middle, so the tops of the letters lean outwards.
  float hit = -1.0; vec2 base = p;
  // Most of the floor is too far from any letter for one to lean over it.
  bool near = field(p) < length(p - uCenter) * uTall + 1.0;
  if (near) for (int i = 0; i <= 18; i++) {
    float k = 1.0 - float(i) / 18.0;
    vec2 q = uCenter + (p - uCenter) / (1.0 + uTall * k);
    if (field(q) < 0.0) { hit = k; base = q; break; }
  }
  bool top = hit > 0.99, wall = hit >= 0.0 && !top;
  bool ground = hit < 0.0;
  float grain = ground ? noise(p * 0.9) * 0.5 + noise(p * 0.21) * 0.35 + noise(p * 0.045) * 0.5 : 0.0;
  float speck = hash(floor(p * uDpr));
  vec3 sum = vec3(0.0);
  float d = field(base);
  vec2 out_ = ground ? vec2(0.0) : slope(base);
  float bevel = smoothstep(-5.0, -0.5, d);
  vec3 normal = top ? normalize(vec3(out_ * bevel * 1.1, 1.0)) : wall ? vec3(out_, 0.12) : vec3((grain - 0.67) * 0.12, (0.67 - grain) * 0.09, 1.0);
  for (int i = 0; i < ${LAMPS}; i++) {
    float power = uLamp[i].z; if (power < 0.01) continue;
    vec2 lamp = uLamp[i].xy; float far = length(lamp - p), size = uLamp[i].w;
    float fall = 1.0 / (1.0 + pow(far / size, 2.0) * 3.2) * smoothstep(size * 5.0, size * 1.5, far);
    if (fall < 0.004) continue;
    vec3 to = normalize(vec3(lamp - base, size * (top ? 0.42 : 0.6)));
    float face = max(dot(normalize(normal), to), 0.0);
    float lit = top ? 1.0 : reach(base + (wall ? out_ * 2.0 : vec2(0.0)), lamp, 1.0 + speck * 2.0);
    float gloss = top ? pow(max(dot(normalize(normal), normalize(to + vec3(0, 0, 1))), 0.0), 40.0) * bevel : 0.0;
    vec3 warm = mix(uGlow, vec3(1.0), 0.45 * exp(-far / size));
    sum += warm * power * fall * lit * (face * (top ? 1.15 : wall ? 0.9 : 0.72) + gloss * 0.9);
    // The bulb and the haze around it.
    sum += (warm * exp(-far / (size * 0.32)) * 0.1 + vec3(1.0, 0.97, 0.92) * smoothstep(5.5, 3.0, far) + warm * exp(-far * 0.16) * 0.7) * power;
  }
  vec3 stuff = top ? vec3(0.9) : wall ? vec3(0.62) : vec3(0.5) * (0.62 + grain * 0.5);
  if (ground) stuff *= mix(0.45, 1.0, smoothstep(0.0, 14.0, d));
  vec3 c = stuff * (sum + uGlow * 0.012 + 0.008);
  // Held down behind the words, so they stay readable wherever the lamp goes.
  float words = smoothstep(uTextTop - 150.0, uTextTop + 6.0, p.y);
  float bright = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(1.0, min(1.0, 0.085 / max(bright, 1e-4)), words);
  c = pow(clamp(1.0 - exp(-c * 1.7), 0.0, 1.0), vec3(1.0 / 2.2));
  color = vec4(c + (hash(gl_FragCoord.xy + 0.5) - 0.5) / 140.0, 1.0);
}`;

/** One pass of the exact distance transform (Felzenszwalb and Huttenlocher). */
function transform(grid: Float64Array, offset: number, stride: number, length: number, f: Float64Array, v: Uint16Array, z: Float64Array) {
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  f[0] = grid[offset];
  for (let q = 1, k = 0, s = 0; q < length; q++) {
    f[q] = grid[offset + q * stride];
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  for (let q = 0, k = 0; q < length; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    grid[offset + q * stride] = f[r] + (q - r) ** 2;
  }
}

/** Distance from every pixel to the edge of the letters, in canvas pixels. */
function distances(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const { data } = ctx.getImageData(0, 0, w, h);
  const outer = new Float64Array(w * h);
  const inner = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255;
    outer[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2;
    inner[i] = a === 1 ? 1e20 : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2;
  }
  const long = Math.max(w, h);
  const [f, v, z] = [new Float64Array(long), new Uint16Array(long), new Float64Array(long + 1)];
  for (const grid of [outer, inner]) {
    for (let x = 0; x < w; x++) transform(grid, x, w, h, f, v, z);
    for (let y = 0; y < h; y++) transform(grid, y * w, 1, w, f, v, z);
  }
  return Float32Array.from(outer, (d, i) => Math.sqrt(d) - Math.sqrt(inner[i]));
}

const room =
  (code: string): SceneSetup =>
  (canvas, root) => {
    const p = createProgram(canvas, fullScreenVertex, fragment);
    if (!p) return null;
    const { gl } = p;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    const plan = document.createElement("canvas");
    const ctx = plan.getContext("2d", { willReadFrequently: true })!;
    let built = "";
    let center = [0, 0];
    let textTop = 0;
    const lamps: { x: number; y: number; power: number }[] = [];
    let mine = { x: 0, y: 0 };
    let next = 0;

    /** Draws the code from above and measures how far everything is from it. */
    const build = (w: number, h: number, font: string) => {
      const words = root.querySelector<HTMLElement>("[data-words]");
      const free = words ? words.offsetTop : h * 0.7;
      const k = Math.min(1.6, 900 / w);
      plan.width = Math.round(w * k);
      plan.height = Math.round(h * k);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.textAlign = "center";
      let px = Math.min(free * 0.82, 340);
      ctx.font = `800 ${px}px ${font}`;
      px *= Math.min(1, (w * 0.74) / ctx.measureText(code).width);
      ctx.font = `800 ${px}px ${font}`;
      const box = ctx.measureText(code);
      const middle = free * 0.54;
      ctx.fillText(code, w / 2, middle + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
      const field = distances(ctx, plan.width, plan.height);
      for (let i = 0; i < field.length; i++) field[i] /= k;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, plan.width, plan.height, 0, gl.RED, gl.FLOAT, field);
      center = [w / 2, middle];
      textTop = words ? words.offsetTop : h;
    };

    return {
      press() {
        lamps[next] = { ...mine, power: 0 };
        next = (next + 1) % (LAMPS - 1);
      },
      draw(f) {
        const key = [f.width, f.height, f.font].join("|");
        if (key !== built) {
          built = key;
          build(f.width, f.height, f.font);
        }
        const size = Math.max(150, Math.min(f.width * 0.3, 300));
        const t = f.still ? 0 : f.time;
        // With nobody holding it, the lamp wanders around the letters by itself.
        const [wx, wy] = [center[0] + Math.cos(t * 0.5 - 2.1) * f.width * 0.36, center[1] + Math.sin(t * 0.77 - 2.1) * textTop * 0.42];
        const hold = f.still ? Number(f.pointer.inside) : f.pointer.over;
        mine = { x: wx + (f.pointer.x - wx) * hold, y: wy + (f.pointer.y - wy) * hold };
        // An old bulb: mostly steady, with a stutter now and then.
        const stutter = f.still ? 1 : 1 - 0.55 * Number(Math.sin(t * 1.3) > 0.985) * Number(Math.sin(t * 60) > 0);
        p.set("uSize", [f.width, f.height]);
        p.set("uDpr", canvas.width / f.width);
        p.set("uTall", 0.075);
        p.set("uTextTop", textTop);
        p.set("uCenter", center);
        p.set("uGlow", mix(f.colors.accent, { css: "", rgb: [1, 0.86, 0.66] }, 0.24).rgb);
        p.set("uLamp[0]", [mine.x, mine.y, 2.5 * stutter, size]);
        for (let i = 0; i < LAMPS - 1; i++) {
          const lamp = lamps[i];
          if (lamp) lamp.power = f.still ? 1 : damp(lamp.power, 1, 7, f.dt);
          p.set(`uLamp[${i + 1}]`, lamp ? [lamp.x, lamp.y, lamp.power * 1.5, size * 0.75] : [0, 0, 0, 1]);
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: p.dispose,
    };
  };

export function Flashlight404({
  code = "404",
  title = "Nobody turned the lights on here",
  description = "The page you want moved, or it never existed.",
  actions = [{ label: "Back to the home page", href: "/" }],
  className,
}: Flashlight404Props) {
  const setup = React.useMemo(() => room(code), [code]);
  return (
    <Scene
      setup={setup}
      maxDpr={1.5}
      className={cn(
        // Dark in every theme, with a trace of the theme's own hue.
        "flex min-h-[36rem] w-full cursor-crosshair flex-col justify-end bg-[oklch(from_var(--background)_0.13_min(c,0.02)_h)] text-[oklch(from_var(--background)_0.97_min(c,0.015)_h)]",
        className,
      )}
    >
      <div data-words className="flex flex-col items-center px-6 pt-4 pb-14 text-center">
        <p className="sr-only">Error {code}</p>
        <h2 className="display max-w-xl text-3xl text-balance">{title}</h2>
        <p className="mt-3 max-w-md text-pretty opacity-90">{description}</p>
        {actions.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {actions.map((action, i) => (
              <a
                key={action.href + action.label}
                href={action.href}
                className={cn(
                  "inline-flex h-11 items-center rounded-control px-5 text-sm font-medium transition-opacity duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-current",
                  i === 0
                    ? "bg-[oklch(from_var(--background)_0.97_min(c,0.015)_h)] text-[oklch(from_var(--background)_0.16_min(c,0.02)_h)] outline-[oklch(from_var(--background)_0.97_min(c,0.015)_h)]!"
                    : "border border-current",
                )}
              >
                {action.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </Scene>
  );
}
