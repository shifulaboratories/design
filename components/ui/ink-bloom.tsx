"use client";
/**
 * InkBloom: pictures that change like ink soaking into wet paper. A drop lands where you click, feathers
 * out along the fibres, and the next picture develops out of the stain.
 *
 * Use when: a portfolio, story or product gallery needs a change of picture that people will want to trigger again.
 *
 * Usage:
 * ```tsx
 * <InkBloom
 *   pictures={[
 *     { src: "/work/coast.jpg", alt: "Coast road at dusk", title: "Coast" },
 *     { src: "/work/harbour.jpg", alt: "Boats in the harbour", title: "Harbour" },
 *   ]}
 *   interval={6}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, type LiveValue, type SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { coverGlsl, loadTextures } from "@/lib/textures";

export type InkBloomPicture = { src: string; alt: string; /** Shown under the picture. */ title?: string };

export type InkBloomProps = {
  pictures: InkBloomPicture[];
  /** Width divided by height. */
  ratio?: number;
  /** Colour of the ink before the picture develops. Defaults to a dark tint of the theme's accent. */
  ink?: [red: number, green: number, blue: number];
  /** Seconds for a stain to cover the paper. */
  duration?: number;
  /** Seconds between changes when nobody clicks. 0 waits for people. */
  interval?: number;
  onChange?: (index: number) => void;
  className?: string;
};

const DROPS = 9;

const fragment = `
uniform sampler2D uFrom, uTo;
uniform float uFromShape, uToShape, uGrow, uDevelop;
uniform vec3 uInk;
uniform vec4 uDrops[${DROPS}];
${coverGlsl}
/** Wet paper: long tangled fibres with a fine tooth on top. */
float paper(vec2 p) {
  float fibres = noise(turn(0.6) * p * vec2(0.035, 0.5)) + noise(turn(-0.9) * p * vec2(0.03, 0.42)) + noise(turn(2.1) * p * vec2(0.04, 0.6));
  return fibres / 3.0 * 0.6 + noise(p * 0.9) * 0.4;
}
/** When the ink reaches a point, in pixels of travel. */
float reach(vec2 p) {
  // It runs faster along the fibres, so the edge grows feathers.
  vec2 bend = vec2(fbm(p * 0.011 + 3.0), fbm(p * 0.011 + 40.0)) - 0.5;
  float fine = noise(p * 0.07) * 0.6 + noise(p * 0.19) * 0.4;
  float far = 1e5;
  for (int i = 0; i < ${DROPS}; i++) {
    vec2 to = p - uDrops[i].xy + bend * 120.0;
    float d = length(to);
    vec2 a = to / max(d, 1.0);
    // Thin fingers that reach further out the longer the ink has run.
    float finger = noise(a * (7.0 + d * 0.004) + float(i) * 13.0) * 0.6 + noise(a * 21.0 + float(i) * 5.0) * 0.4;
    d = d * uDrops[i].w * (0.78 + finger * 0.5) + uDrops[i].z;
    float k = 46.0, h = max(k - abs(far - d), 0.0) / k;
    far = min(far, d) - h * h * k * 0.25;
  }
  return far + (fine - 0.5) * 34.0;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, uv = vec2(at.x, uSize.y - at.y) / uSize;
  float box = uSize.x / uSize.y, grain = paper(at);
  vec3 from = texture(uFrom, cover(uv, box, uFromShape)).rgb;
  vec3 c = from;
  if (uDevelop > 0.0) {
    float wet = uGrow - reach(at);
    // The paper darkens just ahead of the ink, where the water has already arrived.
    float damp = smoothstep(-46.0, 0.0, wet) * (1.0 - smoothstep(0.0, 30.0, wet));
    c *= 1.0 - damp * 0.16;
    float stain = smoothstep(-1.5, 5.0, wet + (grain - 0.5) * 9.0);
    // Water comes back through the fresh stain in places and leaves pale blooms.
    float wash = fbm(at * 0.016 + 9.0);
    float dark = 0.5 + 0.5 * smoothstep(0.2, 0.75, wash) + (grain - 0.5) * 0.3;
    // Pigment is carried outwards and dries in a dark line at the edge.
    dark += 0.75 * exp(-max(wet, 0.0) / 7.0) + 0.25 * exp(-max(wet, 0.0) / 40.0);
    vec3 stained = vec3(0.97, 0.96, 0.93) * pow(uInk, vec3(clamp(dark, 0.0, 1.3) * 0.9));
    vec3 to = texture(uTo, cover(uv + (wash - 0.5) * 0.05 * (1.0 - uDevelop), box, uToShape)).rgb;
    // The picture comes up out of the ink: its dark parts first, then the light ones.
    float light = dot(to, vec3(0.3, 0.59, 0.11));
    float ready = smoothstep(0.0, 1.0, clamp((wet - 40.0 - light * 70.0 - wash * 90.0) / 190.0, 0.0, 1.0));
    ready = mix(ready, 1.0, smoothstep(0.75, 1.0, uDevelop));
    vec3 developing = mix(stained * mix(vec3(1.0), to * 1.5, ready), to, ready * ready);
    c = mix(c, developing, stain);
  }
  // A little of the paper's tooth stays in the picture.
  c *= 0.965 + grain * 0.07;
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

type Show = { index: number; at: { x: number; y: number } | null; turn: number };

const bloom =
  (sources: string[], duration: number, ink: [number, number, number] | undefined, show: LiveValue<Show>): SceneSetup =>
  (canvas, root, redraw) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    if (!pass) return null;
    const pictures = loadTextures(pass.gl, sources, () => redraw());
    const drops = new Float32Array(DROPS * 4);
    const place = pass.gl.getUniformLocation(pass.program, "uDrops");
    let from = show.get().index;
    let to = from;
    let turn = show.get().turn;
    let grow = 0;
    let far = 1;
    let painted = false;

    /** One big drop, a few splashes near it and some that land later. */
    const land = (width: number, height: number) => {
      const { at, turn } = show.get();
      let seed = turn * 97 + 13;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 4; i++) random();
      const x = (at?.x ?? 0.3 + random() * 0.4) * width;
      const y = (1 - (at?.y ?? 0.3 + random() * 0.4)) * height;
      const size = Math.hypot(width, height);
      drops.set([x, y, 0, 1]);
      for (let i = 1; i < DROPS; i++) {
        const a = random() * Math.PI * 2;
        const near = i < 5;
        const d = near ? size * (0.07 + random() * 0.1) : 0;
        drops.set(
          near ? [x + Math.cos(a) * d, y + Math.sin(a) * d, 10 + random() * 60, 1.9 + random() * 1.4] : [random() * width, random() * height, size * (0.16 + random() * 0.24), 1.15 + random() * 0.5],
          i * 4,
        );
      }
      far = size * 0.62 + 330;
    };

    return {
      draw(f) {
        const next = show.get();
        if (next.turn !== turn) {
          turn = next.turn;
          if (to !== from) from = to;
          to = next.index;
          grow = 0;
          land(f.width, f.height);
        }
        const [a, b] = [pictures[from] ?? pictures[to], pictures[to]];
        if (!a) return;
        if (!painted) root.dataset.painted = "";
        painted = true;
        if (to !== from && b) {
          grow = f.still ? 1 : grow + f.dt / duration;
          if (grow >= 1) [from, grow] = [to, 0];
        }
        const shown = pictures[from] ?? a;
        const tint = ink ?? f.colors.accent.rgb.map((v, i) => v * 0.07 + [0.035, 0.05, 0.2][i]);
        pass.use(
          null,
          {
            uSize: [f.width, f.height],
            uDpr: f.dpr,
            uFromShape: shown.aspect,
            uToShape: (b ?? shown).aspect,
            // Quick when it lands, slower as it soaks in.
            uGrow: far * (1 - (1 - grow) ** 1.35),
            uDevelop: grow,
            uInk: tint,
          },
          { uFrom: shown.texture, uTo: (b ?? shown).texture },
        );
        pass.gl.uniform4fv(place, drops);
        pass.fill();
      },
      dispose() {
        delete root.dataset.painted;
        pass.dispose();
      },
    };
  };

export function InkBloom({ pictures, ratio = 4 / 3, ink, duration = 3.6, interval = 0, onChange, className }: InkBloomProps) {
  const [index, setIndex] = React.useState(0);
  const [show] = React.useState(() => liveValue<Show>({ index: 0, at: null, turn: 0 }));
  const box = React.useRef<HTMLDivElement>(null);
  const sources = pictures.map((p) => p.src).join("\n");
  const dye = ink?.join();
  const setup = React.useMemo(
    () => bloom(sources.split("\n"), duration, dye ? (dye.split(",").map(Number) as [number, number, number]) : undefined, show),
    [sources, duration, dye, show],
  );
  const go = (to: number, at: Show["at"] = null) => {
    const next = (to + pictures.length) % pictures.length;
    if (next === show.get().index) return;
    show.set({ index: next, at, turn: show.get().turn + 1 });
    setIndex(next);
    onChange?.(next);
  };
  const auto = React.useEffectEvent(() => {
    // Leave the picture alone while someone is on it, off screen, or when they asked for less motion.
    const el = box.current;
    if (!el || document.hidden || el.matches(":hover, :focus-within") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { top, bottom } = el.getBoundingClientRect();
    if (bottom > 0 && top < window.innerHeight) go(index + 1);
  });
  React.useEffect(() => {
    if (!interval) return;
    const timer = setInterval(() => auto(), interval * 1000);
    return () => clearInterval(timer);
  }, [interval]);

  const current = pictures[index];
  return (
    <div ref={box} className={cn("w-full", className)}>
      <style href="sd-ink-bloom" precedence="default">{`[data-painted] > .sd-ink-picture { opacity: 0; }`}</style>
      <Scene setup={setup} maxDpr={1.5} pauseButton={false} className="w-full bg-surface-2">
        <div className="sd-ink-picture" style={{ aspectRatio: ratio }}>
          {/* The real picture, for screen readers and browsers without WebGL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current.src} alt={current.alt} crossOrigin="anonymous" className="size-full object-cover" />
        </div>
        <button
          type="button"
          aria-label="Drop ink to show the next picture"
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            // A key press has no position, so the ink picks its own spot.
            go(index + 1, e.detail ? { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height } : null);
          }}
          className="absolute inset-0 cursor-pointer rounded-ui focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
        />
      </Scene>
      <div className="mt-3 flex min-h-8 items-center justify-between gap-4">
        <p aria-live="polite" className="text-sm font-medium text-foreground">
          {current.title}
        </p>
        <div className="flex">
          {pictures.map((p, i) => (
            <button
              key={p.src}
              type="button"
              aria-label={`Show ${p.title ?? `picture ${i + 1}`}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className="group grid size-8 cursor-pointer place-items-center rounded-control focus-visible:outline-2 focus-visible:outline-accent"
            >
              {/* Blots rather than dots. */}
              <span
                className={cn(
                  "size-2.5 rounded-[58%_42%_61%_39%/45%_60%_40%_55%] transition-[scale,background-color] duration-200 motion-reduce:transition-none",
                  i === index ? "scale-125 bg-foreground" : "bg-muted/60 group-hover:bg-muted",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
