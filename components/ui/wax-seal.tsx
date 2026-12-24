"use client";
/**
 * WaxSeal: a button that seals the deal. Press it and hot wax pools on the paper, a brass stamp comes
 * down, and it lifts off a glossy seal with your initials or logo in it. Press again to crack it open.
 *
 * Use when: signing a contract, sending an invitation or confirming something people should feel they did.
 *
 * Usage:
 * ```tsx
 * <WaxSeal initials="S" label="Seal the agreement" onSealedChange={(sealed) => save(sealed)} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, type LiveValue, type SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { distanceField, drawOutline, fieldTexture, sketch, soften } from "@/lib/shapes";

export type WaxSealProps = {
  /** One or two letters pressed into the wax. */
  initials?: string;
  /** The `d` of a logo's SVG path, instead of initials. */
  path?: string;
  viewBox?: string;
  /** Colour of the wax. "accent" follows the theme. */
  wax?: "red" | "blue" | "green" | "black" | "accent";
  /** What pressing it does, for screen readers and the hint. */
  label?: string;
  /** Read out once it is sealed. */
  sealedLabel?: string;
  /** Start sealed. */
  defaultSealed?: boolean;
  /** Let a second press crack the seal open. */
  breakable?: boolean;
  onSealedChange?: (sealed: boolean) => void;
  className?: string;
};

const waxes = { red: [0.46, 0.018, 0.028], blue: [0.04, 0.12, 0.36], green: [0.03, 0.24, 0.13], black: [0.05, 0.05, 0.06] } as const;
const N = 200;

const fragment = `
uniform sampler2D uMark; uniform vec3 uWax; uniform float uPour, uPress_, uLift, uCrack, uHint, uUnit;
/** Edge of the pool of wax: round, with lobes where it ran. */
float pool(vec2 p, float size) {
  float a = atan(p.y, p.x);
  float lobes = 0.055 * sin(a * 3.0 + 0.7) + 0.045 * sin(a * 5.0 + 2.1) + 0.03 * sin(a * 8.0 + 4.0) + 0.018 * sin(a * 13.0);
  float d = length(p) - size * (1.0 + lobes * (0.45 + 0.55 * uPress_));
  // Two drips that got away.
  vec2 q = p - vec2(0.98, -0.62) * size;
  float k = 0.2 * size, e = length(q) - 0.13 * size;
  float h = max(k - abs(d - e), 0.0) / k;
  return min(d, e) - h * h * k * 0.25;
}
/** x is the height of the wax. */
float height(vec2 p) {
  float size = 0.8 * uPour * (1.0 + 0.09 * uPress_);
  float d = pool(p, size);
  float in_ = clamp(-d / 0.17, 0.0, 1.0);
  float h = 0.17 * sqrt(max(0.0, 1.0 - (1.0 - in_) * (1.0 - in_)));
  h += 0.012 * (fbm(p * 5.0) - 0.5) * in_;
  // Where the stamp went in: a round dish with a bank pushed up around it.
  float r = length(p);
  float dish = smoothstep(0.6, 0.545, r) * uPress_;
  h += 0.055 * exp(-pow((r - 0.645) / 0.06, 2.0)) * uPress_ * in_;
  h = mix(h, 0.062, dish);
  float ring = smoothstep(0.022, 0.006, abs(r - 0.485));
  float beads = smoothstep(0.024, 0.008, length(vec2(r - 0.43, (fract(atan(p.y, p.x) * 44.0 / 6.2832) - 0.5) * 6.2832 / 44.0 * 0.43)));
  float mark = texture(uMark, vec2(p.x, -p.y) / 0.78 + 0.5).r;
  float raised = smoothstep(0.028, -0.028, mark);
  h += dish * (ring * 0.022 + beads * 0.016 + raised * 0.038);
  return h;
}
vec4 over(vec4 a, vec4 b) { return a + b * (1.0 - a.a); }
/** Brass seen from above: turned on a lathe, so the light fans out from the middle. */
vec4 stamp(vec2 p, float up) {
  float size = 0.62 * (1.0 + up * 0.5);
  float r = length(p) / size, aa = fwidth(r);
  if (r > 1.0 + aa) return vec4(0.0);
  float a = atan(p.y, p.x);
  float fan = 0.5 + 0.5 * cos(a * 2.0 - 1.2 + uPointer.x / uSize.x * 1.5 * uOver);
  fan = pow(fan, 3.0) * 0.8 + 0.3 * pow(0.5 + 0.5 * cos(a * 3.0 + 1.0), 6.0);
  float grooves = noise(vec2(r * 90.0, 1.0)) * 0.12;
  float knob = smoothstep(0.52, 0.5, r);
  vec3 brass = mix(vec3(0.33, 0.2, 0.06), vec3(1.0, 0.83, 0.5), clamp(fan + grooves, 0.0, 1.0));
  // A domed handle in the middle, dark wood with a glint.
  vec3 n = normalize(vec3(p / size / 0.52, sqrt(max(0.05, 1.0 - r * r / 0.27))));
  vec3 wood = mix(vec3(0.1, 0.045, 0.025), vec3(0.34, 0.16, 0.08), noise(p * vec2(6.0, 30.0) + 3.0)) * (0.45 + 0.8 * max(dot(n, normalize(vec3(-0.5, 0.6, 0.7))), 0.0));
  wood += pow(max(dot(reflect(-normalize(vec3(-0.5, 0.6, 0.9)), n), vec3(0, 0, 1)), 0.0), 40.0) * 0.8;
  vec3 c = mix(brass, wood, knob);
  c *= 1.0 - 0.55 * smoothstep(0.05, 0.0, abs(r - 0.53));
  c *= 0.75 + 0.25 * smoothstep(1.0, 0.94, r);
  c += 0.35 * smoothstep(0.03, 0.0, abs(r - 0.965)) * fan;
  float cover_ = smoothstep(1.0 + aa, 1.0 - aa, r);
  return vec4(c * cover_, cover_);
}
vec4 wax(vec2 p) {
  float size = 0.8 * uPour * (1.0 + 0.09 * uPress_);
  if (size < 0.02) return vec4(0.0);
  float d = pool(p, size), aa = fwidth(d);
  float a = smoothstep(aa, -aa, d);
  if (a <= 0.0) return vec4(0.0);
  const float e = 0.006;
  float h = height(p);
  vec2 slope = vec2(height(p + vec2(e, 0)) - height(p - vec2(e, 0)), height(p + vec2(0, e)) - height(p - vec2(0, e))) / (2.0 * e);
  vec3 n = normalize(vec3(-slope * 1.25, 1.0));
  vec3 light = normalize(vec3(mix(vec2(-0.55, 0.65), (uPointer / uSize - 0.5) * 2.4, uOver * 0.65), 0.62));
  float lit = max(dot(n, light), 0.0);
  // Light travels a little way through wax, so thin edges glow and shadows stay warm.
  float thin = smoothstep(0.13, 0.0, h);
  float hollow = clamp((height(p + light.xy * 0.05) - h) * 7.0, 0.0, 0.6);
  vec3 c = uWax * (0.14 + 0.92 * lit) * (1.0 - hollow * 0.55);
  c += uWax * uWax * 1.3 * thin * (0.4 + lit * 0.6) + uWax * 0.18 * thin;
  vec3 r = reflect(vec3(0, 0, -1), n);
  float gloss = pow(max(dot(r, light), 0.0), 36.0) * 0.75 + pow(max(dot(r, light), 0.0), 7.0) * 0.13;
  // A window reflected in the rounded edge.
  float pane = smoothstep(0.07, 0.0, abs(r.x + 0.42) - 0.12) * smoothstep(0.07, 0.0, abs(r.y - 0.52) - 0.13);
  float hot = 1.0 - uPress_ * 0.25;
  c += (gloss + pane * 0.42) * hot * mix(vec3(1.0), uWax + 0.35, 0.25);
  c += 0.07 * pow(1.0 - n.z, 2.0);
  return vec4(sqrt(clamp(c, 0.0, 1.0)) * a, a);
}
float shadow(vec2 p, float size, float soft) { return smoothstep(soft, -soft, length(p) - size); }
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, p = (at - uSize * 0.5) / uUnit;
  vec4 c = vec4(0.0);
  // The hint: a dashed ring where the wax will go.
  float r = length(p);
  float dash = smoothstep(0.35, 0.42, abs(fract(atan(p.y, p.x) * 24.0 / 6.2832) - 0.5));
  float ring = smoothstep(1.6 / uUnit, 0.4 / uUnit, abs(r - 0.66)) * (1.0 - dash) * uHint;
  c = over(vec4(uForeground * ring * 0.55, ring * 0.55), c);
  float ghost = smoothstep(0.008, -0.008, texture(uMark, vec2(p.x, -p.y) / 0.78 + 0.5).r) * uHint * 0.16;
  c = over(vec4(uForeground * ghost, ghost), c);
  if (uCrack < 1.0) {
    // The crack runs across it in short jagged steps, and the halves slide apart.
    float jag = (noise(vec2(p.x * 7.0, 2.0)) - 0.5) * 0.2 + (noise(vec2(p.x * 23.0, 5.0)) - 0.5) * 0.07;
    float open = uCrack * uCrack;
    for (float s = -1.0; s < 2.0; s += 2.0) {
      vec2 q = p - vec2(-0.1 * s, s * 0.42) * open;
      float t = -s * 0.32 * open;
      q = mat2(cos(t), sin(t), -sin(t), cos(t)) * q;
      float line = q.y - q.x * 0.25 - (noise(vec2(q.x * 7.0, 2.0)) - 0.5) * 0.2 - (noise(vec2(q.x * 23.0, 5.0)) - 0.5) * 0.07;
      float half_ = uCrack > 0.0 ? smoothstep(-0.006, 0.006, line * s) : (s > 0.0 ? 1.0 : 0.0);
      float fade = 1.0 - smoothstep(0.55, 1.0, uCrack);
      vec2 fall = q + vec2(-0.035, 0.055);
      float under = smoothstep(0.09, -0.07, pool(fall, 0.8 * uPour * (1.0 + 0.09 * uPress_))) * step(0.02, uPour) * (uCrack > 0.0 ? smoothstep(-0.07, 0.05, line * s) : half_) * 0.42 * fade;
      c = over(vec4(0.0, 0.0, 0.0, under), c);
      vec4 w = wax(q);
      if (uCrack > 0.0) w.rgb *= 1.0 - 0.45 * smoothstep(0.04, 0.0, abs(line));
      c = over(w * half_ * fade, c);
    }
  }
  // The stamp comes in from above, out of focus shadow first.
  if (uLift < 1.0) {
    float up = uLift, seen = smoothstep(1.0, 0.7, up);
    vec2 drift = vec2(0.32, 0.5) * up * up;
    float s = shadow(p - drift + vec2(-0.06, 0.09) * (1.0 + up * 5.0), 0.62, 0.05 + up * 0.35) * 0.5 * seen;
    c = over(vec4(0.0, 0.0, 0.0, s), c);
    c = over(stamp(p - drift, up) * seen, c);
  }
  color = c;
}`;

type Phase = { sealed: boolean; at: number; jump: boolean };

const press =
  (initials: string, path: string | undefined, viewBox: string | undefined, wax: NonNullable<WaxSealProps["wax"]>, phase: LiveValue<Phase>): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    if (!pass) return null;
    const { gl } = pass;
    let mark: WebGLTexture | null = null;
    let built = "";
    let clock = 0;
    let seen = phase.get().at;
    const ease = (from: number, to: number) => {
      const t = Math.max(0, Math.min(1, (clock - from) / (to - from)));
      return t * t * (3 - 2 * t);
    };
    return {
      draw(f) {
        const key = `${f.font} ${document.fonts?.status}`;
        if (key !== built) {
          built = key;
          if (mark) gl.deleteTexture(mark);
          const ctx = sketch(N, N);
          drawOutline(ctx, { path, viewBox, text: initials }, f.font, 0.6, 700);
          const field = soften(distanceField(ctx), N, N, 1);
          mark = fieldTexture(gl, [field.map((v) => v / N)], N, N);
        }
        const { sealed, at, jump } = phase.get();
        if (at !== seen) [seen, clock] = [at, 0];
        clock = f.still || jump ? 99 : clock + f.dt;
        // Sealing: pour, a beat, stamp down, hold, lift away. Breaking: crack, slide, gone.
        const down = ease(1.15, 1.6);
        const lift = sealed ? (clock < 1.6 ? 1 - down : ease(2.05, 2.75)) : 1;
        const pour = sealed ? ease(-0.25, 1.15) : 1;
        const { width, height } = f;
        pass.use(
          null,
          {
            uSize: [width, height],
            uDpr: f.dpr,
            uTime: f.time,
            uPointer: [f.pointer.x, height - f.pointer.y],
            uOver: f.still ? 0 : f.pointer.over,
            uForeground: f.colors.foreground.rgb,
            uWax: wax === "accent" ? f.colors.accent.rgb.map((v) => v * v * 0.72 + 0.01) : waxes[wax],
            uUnit: Math.min(width, height) / 2.35,
            uPour: pour,
            uPress_: sealed ? ease(1.5, 1.68) : 1,
            uLift: lift,
            uCrack: sealed ? 0 : at === 0 ? 1 : Math.min(1, clock / 0.8),
            uHint: sealed ? 1 - ease(0, 0.3) : at === 0 ? 1 : ease(0.5, 0.9),
          },
          { uMark: mark! },
        );
        pass.fill();
        root.toggleAttribute("data-busy", clock < (sealed ? 2.75 : 0.8));
      },
      dispose: pass.dispose,
    };
  };

export function WaxSeal({
  initials = "S",
  path,
  viewBox,
  wax = "red",
  label = "Seal it",
  sealedLabel = "Sealed",
  defaultSealed = false,
  breakable = true,
  onSealedChange,
  className,
}: WaxSealProps) {
  const [sealed, setSealed] = React.useState(defaultSealed);
  const [phase] = React.useState(() => liveValue<Phase>({ sealed: defaultSealed, at: 0, jump: defaultSealed }));
  const setup = React.useMemo(() => press(initials, path, viewBox, wax, phase), [initials, path, viewBox, wax, phase]);
  return (
    <div className={cn("relative size-52", className)}>
      <Scene
        setup={setup}
        maxDpr={2}
        pauseButton={false}
        className="size-full overflow-visible! rounded-full!"
        fallback={<div className={cn("absolute inset-[18%] grid place-items-center rounded-full border-2 text-4xl font-bold", sealed ? "border-danger text-danger" : "border-dashed border-border text-muted")}>{!path && initials}</div>}
      >
        <button
          type="button"
          aria-pressed={sealed}
          disabled={sealed && !breakable}
          onClick={(e) => {
            // Mid-pour, wait for the stamp to finish.
            if (e.currentTarget.parentElement?.hasAttribute("data-busy")) return;
            phase.set({ sealed: !sealed, at: phase.get().at + 1, jump: false });
            setSealed(!sealed);
            onSealedChange?.(!sealed);
          }}
          className="absolute inset-[8%] cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-default"
        >
          <span className="sr-only">{label}</span>
        </button>
      </Scene>
      <span aria-live="polite" className="sr-only">
        {sealed ? sealedLabel : ""}
      </span>
    </div>
  );
}
