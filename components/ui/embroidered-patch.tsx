"use client";
/**
 * EmbroideredPatch: your logo sewn in thread onto twill, with a merrowed edge. The needle stitches it in
 * when it scrolls into view, and the thread shines as the cursor moves the light.
 *
 * Use when: badges, achievements, memberships, merch or a brand mark should feel made by hand.
 *
 * Usage:
 * ```tsx
 * <EmbroideredPatch
 *   label="Night Swim Club"
 *   layers={[{ path: "M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z", color: "#ffd66b", angle: 20 }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, type LiveValue, type SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { distanceField, drawOutline, fieldTexture, sketch } from "@/lib/shapes";

export type EmbroideredPatchLayer = {
  /** The `d` of an SVG path. Later layers are sewn on top. */
  path?: string;
  /** A letter or short word, instead of a path. */
  text?: string;
  /** Thread colour as hex, like "#ffd66b". Leave it out for the theme's accent. */
  color?: string;
  /** Direction of the stitches, in degrees. */
  angle?: number;
};

export type EmbroideredPatchProps = {
  /** One to four shapes, each in its own thread. */
  layers: EmbroideredPatchLayer[];
  /** The viewBox the paths share. */
  viewBox?: string;
  /** What the patch shows, for screen readers. */
  label: string;
  /** Outline of the patch. */
  shape?: "circle" | "shield" | "square" | "hexagon";
  /** Fabric colour as hex. Leave it out for a dark tint of the accent. */
  fabric?: string;
  /** Thread colour of the edge as hex. Leave it out for the theme's accent. */
  edge?: string;
  /** Share of the patch the logo fills, 0 to 1. */
  fill?: number;
  /** Seconds the needle takes. 0 shows it finished. */
  duration?: number;
  className?: string;
};

const N = 256;
const shapes = { circle: 0, shield: 1, square: 2, hexagon: 3 };

const fragment = `
uniform sampler2D uArt; uniform vec4 uAngles; uniform vec3 uThread[4]; uniform vec3 uFabric, uEdge;
uniform float uLayers, uSewn, uShape, uUnit, uNeedle;
/** The patch's outline, 1 unit from middle to edge. */
float outline(vec2 p) {
  if (uShape < 0.5) return length(p) - 1.0;
  if (uShape < 1.5) {
    p.x = abs(p.x);
    // Straight shoulders, then two arcs that meet in a point.
    float top = max(p.x - 0.86, p.y - 0.92 - 0.06 * cos(p.x * 3.4));
    float low = length(p - vec2(-0.62, 0.12)) - 1.48;
    return p.y > 0.12 ? top : max(low, p.x - 0.86);
  }
  if (uShape < 2.5) { vec2 q = abs(p) - 0.68; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.24; }
  p = abs(p); return max(dot(p, vec2(0.8660254, 0.5)), p.y) - 0.92;
}
vec4 art(vec2 p) { return texture(uArt, vec2(p.x, -p.y) * 0.5 + 0.5); }
/** Light along a thread: a bright band across the direction it runs, like hair or satin. */
vec3 satin(vec3 dye, vec2 along, float round_, vec3 light, float twist) {
  vec3 t = normalize(vec3(along, 0.16 * twist));
  float tl = dot(t, light), th = dot(t, normalize(light + vec3(0.0, 0.0, 1.0)));
  float soft = sqrt(max(0.0, 1.0 - tl * tl)), shine = pow(sqrt(max(0.0, 1.0 - th * th)), 26.0);
  float body = 0.32 + 0.68 * round_;
  return dye * (0.2 + 0.9 * soft) * body + (dye * 0.5 + 0.35) * shine * round_ * 0.5;
}
vec3 light() { return normalize(vec3(mix(vec2(-0.5, 0.6), (uPointer - uSize * 0.5) / uUnit * 0.8, uOver * 0.75), 0.75)); }
/** Twill: diagonal ribs crossed by a fine weave. */
vec3 twill(vec2 p, vec3 l) {
  vec2 q = turn(0.72) * p * 62.0;
  q.x += noise(p * 5.0) * 0.5;
  float rib = abs(fract(q.x) - 0.5) * 2.0;
  float weave = 0.5 + 0.5 * sin(q.y * 5.2 + floor(q.x) * 2.4);
  float h = (1.0 - rib * rib) * (0.75 + 0.25 * weave);
  float fuzz = noise(p * 190.0) * 0.12;
  return uFabric * (0.42 + 0.72 * h + fuzz) * (0.72 + 0.4 * l.z) + 0.012 * h;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, p = (at - uSize * 0.5) / uUnit;
  vec3 l = light();
  float d = outline(p), px = 1.0 / uUnit;
  const float border = 0.105;
  // The merrowed edge is a fat cord of slanted loops, so the outline itself is a little bumpy.
  const float g = 0.004;
  vec2 out_ = normalize(vec2(outline(p + vec2(g, 0)) - outline(p - vec2(g, 0)), outline(p + vec2(0, g)) - outline(p - vec2(0, g))) + 1e-6);
  vec2 way = vec2(-out_.y, out_.x);
  float run = uShape < 0.5 ? atan(p.y, p.x) : dot(p, way) + atan(p.y, p.x) * 0.35;
  float loops = uShape < 0.5 ? 132.0 / 6.2832 : 25.0;
  float loop = run * loops + (d + border) * 7.0;
  float strand = abs(fract(loop) - 0.5) * 2.0;
  float bumpy = (1.0 - strand * strand) * 0.013;
  float body = d - bumpy;
  float a = smoothstep(px, -px, body);
  vec2 fall = vec2(-0.03, 0.05);
  float under = smoothstep(0.07, -0.05, outline(p + fall)) * (uDark > 0.5 ? 0.55 : 0.32);
  vec4 c = vec4(0.0, 0.0, 0.0, under);
  if (a > 0.0) {
    vec3 s = twill(p, l);
    // The cord throws a soft shadow onto the cloth.
    s *= 0.55 + 0.45 * smoothstep(-border + 0.01, -border - 0.09, d);
    vec4 field = art(p);
    float total = uSewn * uLayers;
    vec2 needle = vec2(9.0);
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uLayers) break;
      float angle = uAngles[i];
      vec2 along = vec2(cos(angle), sin(angle)), across = vec2(-along.y, along.x);
      const float count = 58.0;
      float row = dot(p, across) * count;
      // Rows wander a hair, as thread does.
      row += (noise(vec2(dot(p, along) * 5.0, floor(row) * 0.7)) - 0.5) * 0.22;
      float id = floor(row), f = abs(fract(row) - 0.5) * 2.0;
      float ends = (hash(vec2(id, float(i))) - 0.5) * 0.022;
      float inside = field[i] + ends;
      // The needle goes row by row, there and back.
      float done = clamp(total - float(i), 0.0, 1.0);
      float head = mix(-0.92, 0.92, done) * count;
      float laid = id < floor(head) ? 1.0 : id > floor(head) ? 0.0 : step(dot(p, along) * (mod(id, 2.0) > 0.5 ? -1.0 : 1.0), (fract(head) * 2.0 - 1.0) * 0.8);
      if (done >= 1.0) laid = 1.0;
      if (done <= 0.0) laid = 0.0;
      if (done > 0.0 && done < 1.0) needle = along * (mod(floor(head), 2.0) > 0.5 ? -1.0 : 1.0) * (fract(head) * 2.0 - 1.0) * 0.5 + across * (floor(head) + 0.5) / count;
      // Shadow of the raised thread on whatever is beneath it.
      float lift_ = smoothstep(0.034, -0.02, art(p + vec2(-0.012, 0.02))[i]) * laid;
      s *= 1.0 - 0.42 * lift_ * smoothstep(-0.004, 0.006, inside);
      float cover_ = smoothstep(px, -px, inside) * laid;
      if (cover_ > 0.0) {
        float round_ = sqrt(max(0.0, 1.0 - f * f * 0.94));
        // Long rows are tacked down in the middle, offset like bricks.
        float tack = fract(dot(p, along) * 2.9 + (mod(id, 4.0) * 0.27 + hash(vec2(id, 3.0)) * 0.1));
        float dip = 1.0 - 0.4 * smoothstep(0.035, 0.0, min(tack, 1.0 - tack)) * smoothstep(-0.05, -0.12, inside);
        // Two plies twisted together.
        float ply = 0.5 + 0.5 * sin((dot(p, along) * 130.0) + fract(row) * 6.0);
        // Rows curve down at the ends, where they enter the cloth.
        float dive = smoothstep(0.0, -0.05, inside);
        vec3 thread = uThread[i] * (0.9 + 0.2 * hash(vec2(id, 9.0)));
        vec3 lit = satin(thread, along, round_ * dip * (0.86 + 0.14 * ply), l, (1.0 - dive) * (dot(p, along) > 0.0 ? -3.0 : 3.0));
        s = mix(s, lit * (0.6 + 0.4 * dive), cover_);
      }
    }
    if (d > -border - bumpy) {
      float t = clamp((d + border * 0.5) / (border * 0.5), -1.0, 1.0);
      float dome = sqrt(max(0.0, 1.0 - t * t * 0.92));
      float round_ = sqrt(max(0.0, 1.0 - strand * strand * 0.9));
      vec2 slant = normalize(out_ + way * 0.28);
      vec3 n = vec3(out_ * t, dome);
      vec3 cord = satin(uEdge * (0.92 + 0.16 * hash(vec2(floor(loop), 2.0))), slant, round_, l, -t * 4.0);
      cord *= 0.45 + 0.75 * max(dot(normalize(n), l), 0.0);
      s = mix(s, cord, smoothstep(-px, px, d + border + bumpy));
    }
    c = vec4(sqrt(clamp(s, 0.0, 1.0)) * a, a + c.a * (1.0 - a));
    // The needle, and the thread that trails from it.
    vec2 q = p - needle;
    if (uNeedle > 0.5 && needle.x < 5.0) {
      vec2 lean = normalize(vec2(0.42, 0.9));
      float len = dot(q, lean), side = dot(q, vec2(lean.y, -lean.x));
      float w = 0.014 * smoothstep(0.0, 0.16, len);
      float steel = smoothstep(px, -px, abs(side) - w) * step(0.0, len) * step(len, 0.56);
      float eye = smoothstep(px, -px, max(abs(side) - 0.005, abs(len - 0.49) - 0.035));
      float nshade = smoothstep(0.02, 0.0, abs(side + len * 0.22) - w) * step(0.0, len) * step(len, 0.56) * 0.3;
      c.rgb *= 1.0 - nshade * (1.0 - steel);
      vec3 metal = mix(vec3(0.35, 0.38, 0.43), vec3(1.0), smoothstep(0.9, 0.1, abs(side / max(w, 1e-3) + 0.3)));
      c.rgb = mix(c.rgb, metal, steel * (1.0 - eye));
      c.a = max(c.a, steel);
    }
  }
  color = c;
}`;

/** Hex to the linear light the shader works in. */
const linear = (hex: string) => {
  const long = hex.replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3");
  return [0, 2, 4].map((i) => (parseInt(long.slice(i, i + 2), 16) / 255) ** 2);
};

type Look = Required<Pick<EmbroideredPatchProps, "layers" | "viewBox" | "shape" | "fill" | "duration">> & Pick<EmbroideredPatchProps, "fabric" | "edge">;

const sew =
  (look: Look, again: LiveValue<number>): SceneSetup =>
  (canvas) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    if (!pass) return null;
    const { gl } = pass;
    const threads = gl.getUniformLocation(pass.program, "uThread");
    const layers = look.layers.slice(0, 4);
    let picture: WebGLTexture | null = null;
    let built = "";
    let sewn = 0;
    let turns = again.get();
    return {
      draw(f) {
        const key = `${f.font} ${document.fonts?.status}`;
        if (key !== built) {
          built = key;
          if (picture) gl.deleteTexture(picture);
          const fields = layers.map(({ path, text }) => {
            const ctx = sketch(N, N);
            drawOutline(ctx, { path, text, viewBox: look.viewBox }, f.font, look.fill, 800);
            return distanceField(ctx).map((v) => (v * 2) / N);
          });
          picture = fieldTexture(gl, fields, N, N);
        }
        if (again.get() !== turns) [turns, sewn] = [again.get(), 0];
        sewn = f.still || !look.duration ? 1 : Math.min(1, sewn + f.dt / look.duration);
        const accent = f.colors.accent.rgb.map((v) => v * v);
        pass.use(
          null,
          {
            uSize: [f.width, f.height],
            uDpr: f.dpr,
            uTime: f.time,
            uPointer: [f.pointer.x, f.height - f.pointer.y],
            uOver: f.still ? 0 : f.pointer.over,
            uDark: f.colors.foreground.rgb[1] > f.colors.background.rgb[1] ? 1 : 0,
            uAngles: [0, 1, 2, 3].map((i) => ((layers[i]?.angle ?? 25 + i * 50) * Math.PI) / 180),
            uFabric: look.fabric ? linear(look.fabric) : accent.map((v, i) => v * 0.05 + [0.012, 0.014, 0.03][i]),
            uEdge: look.edge ? linear(look.edge) : accent,
            uLayers: layers.length,
            uSewn: sewn,
            uNeedle: sewn > 0 && sewn < 1 ? 1 : 0,
            uShape: shapes[look.shape],
            uUnit: Math.min(f.width, f.height) / 2.2,
          },
          { uArt: picture! },
        );
        gl.uniform3fv(threads, layers.concat(Array(4 - layers.length).fill({})).flatMap((l) => (l.color ? linear(l.color) : accent)));
        pass.fill();
      },
      dispose: pass.dispose,
    };
  };

export function EmbroideredPatch({ layers, viewBox = "0 0 24 24", label, shape = "circle", fabric, edge, fill = 0.62, duration = 5, className }: EmbroideredPatchProps) {
  const [again] = React.useState(() => liveValue(0));
  // Layers are usually written inline, so compare what they say instead of the array.
  const look = JSON.stringify({ layers, viewBox, shape, fabric, edge, fill, duration } satisfies Look);
  const setup = React.useMemo(() => sew(JSON.parse(look), again), [look, again]);
  return (
    <Scene
      setup={setup}
      maxDpr={2}
      pauseButton={false}
      fallback={
        <svg viewBox={viewBox} className="absolute inset-[5%] size-[90%] rounded-full bg-primary p-[18%] text-primary-foreground">
          {layers.map((l, i) => l.path && <path key={i} d={l.path} fill={l.color ?? "currentColor"} />)}
        </svg>
      }
      className={cn("aspect-square w-full max-w-sm rounded-none!", className)}
    >
      <button
        type="button"
        onClick={() => again.set(again.get() + 1)}
        className="absolute inset-[4%] cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="sr-only">{label}. Sew it again</span>
      </button>
    </Scene>
  );
}
