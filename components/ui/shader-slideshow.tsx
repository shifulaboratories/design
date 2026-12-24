"use client";
/**
 * ShaderSlideshow: full-width pictures that melt, ripple or turn to fluted glass on the way to the next one.
 *
 * Use when: a hero, portfolio or product page has three to eight strong pictures and the change between them should be the show.
 *
 * Usage:
 * ```tsx
 * <ShaderSlideshow
 *   label="Recent work"
 *   effect="melt"
 *   slides={[
 *     { src: "/work/harbour.jpg", alt: "A harbour at dusk", title: "Harbour House", caption: "Booking site" },
 *     { src: "/work/alder.jpg", alt: "Alder trees in fog", title: "Alder & Co", caption: "Rebrand" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";
import { coverGlsl, loadTextures } from "@/lib/textures";

export type Slide = {
  src: string;
  /** What the picture shows. */
  alt: string;
  title: string;
  caption?: string;
  /** Makes the title a link. */
  href?: string;
};

export type ShaderSlideshowProps = {
  /** Name of the slideshow for screen readers. */
  label: string;
  slides: Slide[];
  /** How one picture becomes the next. */
  effect?: "melt" | "ripple" | "glass";
  /** Seconds each slide stays. 0 turns off autoplay. */
  interval?: number;
  /** Seconds a change takes. */
  duration?: number;
  className?: string;
};

const effects = { melt: 0, ripple: 1, glass: 2 };

const fragment = `
uniform sampler2D uFrom, uTo;
uniform vec2 uView, uShape, uZoom; uniform float uT, uEffect;
out vec4 color;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float wave(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
/** Rounded drips of different lengths, with sharp notches between them. */
float drips(float x) {
  float at = x * 5.0 + wave(x * 2.0) * 1.5, f = fract(at) * 2.0 - 1.0;
  return wave(x * 2.3 + 5.0) * 0.4 + sqrt(max(0.0, 1.0 - f * f)) * (0.12 + 0.48 * hash(floor(at) + 3.0));
}
${coverGlsl}
vec3 from(vec2 uv) { return texture(uFrom, cover((uv - 0.5) * uZoom.x + 0.5, uView.x / uView.y, uShape.x)).rgb; }
vec3 to(vec2 uv) { return texture(uTo, cover((uv - 0.5) * uZoom.y + 0.5, uView.x / uView.y, uShape.y)).rgb; }

// The new picture pours down over the old one in thick drips with a glossy lip.
vec3 melt(vec2 uv) {
  float wide = uView.x / uView.y, x = uv.x * wide;
  float edge = uT * 1.95 - 0.92 + drips(x) * (0.9 - uT * 0.2);
  float slope = clamp((drips(x + 0.003) - drips(x - 0.003)) / 0.006, -3.5, 3.5);
  float d = (uv.y - edge) / sqrt(1.0 + slope * slope * 0.8);
  // Under the paint: the old picture, sagging a little, in the shadow of the lip.
  vec3 below = from(uv - vec2(0.0, uT * 0.12));
  below *= 1.0 - 0.5 * exp(-max(uv.y - edge, 0.0) * 20.0);
  float lip = 0.075, h = clamp(1.0 + d / lip, 0.0, 1.0);
  vec2 n = normalize(vec2(-slope, 1.0));
  vec2 b = uv;
  // Fresh paint is stretched towards the tip of each drip and settles as it lands.
  b.y -= (1.0 - uT) * 0.32 * exp(min(d, 0.0) * 2.2);
  b -= n * vec2(1.0 / wide, 1.0) * h * h * 0.075;
  vec3 paint = to(b);
  vec3 dome = normalize(vec3(n * h * h * 1.7, 1.0)), light = normalize(vec3(-0.45, -0.6, 0.75));
  paint *= 1.0 + (dot(dome, light) - light.z) * 0.75;
  paint += pow(max(dot(reflect(-light, dome), vec3(0.0, 0.0, 1.0)), 0.0), 26.0) * 0.6 * smoothstep(0.0, 0.3, h);
  paint += pow(max(dot(dome, normalize(vec3(0.35, 0.75, 0.5))), 0.0), 24.0) * 0.22 * h;
  float soft = 1.5 / uView.y;
  return mix(paint, below, smoothstep(-soft, soft, d));
}

// A ring of water runs out from the middle and leaves the new picture behind it.
vec3 ripple(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uView.x / uView.y, 1.0);
  float far = length(p), d = far - uT * (length(vec2(uView.x / uView.y, 1.0)) * 0.5 + 0.35) + 0.12;
  float ring = exp(-d * d * 60.0), swell = sin(d * 46.0) * ring;
  vec2 push = p / max(far, 0.001) * swell * 0.055;
  float split = ring * 0.012;
  vec2 side = p / max(far, 0.001) * split;
  vec3 a = vec3(from(uv + push + side).r, from(uv + push).g, from(uv + push - side).b);
  vec3 b = vec3(to(uv + push + side).r, to(uv + push).g, to(uv + push - side).b);
  vec3 c = mix(b, a, smoothstep(-0.05, 0.05, d));
  float slope = cos(d * 46.0) * ring;
  return c + slope * dot(p / max(far, 0.001), vec2(-0.6, -0.8)) * 0.3 + pow(max(slope, 0.0), 6.0) * 0.18;
}

// Rods of fluted glass sweep across, bending both pictures.
vec3 glass(vec2 uv) {
  float rods = max(6.0, floor(uView.x / 64.0)), at = uv.x * rods, i = floor(at), x = fract(at) - 0.5;
  float t = clamp(uT * 1.9 - i / rods * 0.9, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  float on = sin(t * 3.14159265);
  float bend = x * on * 0.26 + x * x * x * on * 0.9;
  float split = on * 0.006;
  vec2 a = uv - vec2(bend + t * 0.1, 0.0), b = uv - vec2(bend - (1.0 - t) * 0.1, 0.0);
  vec3 c = mix(from(a), to(b), smoothstep(0.35, 0.65, t + x * 0.3 * on));
  c.r = mix(c.r, mix(from(a + split).r, to(b + split).r, step(0.5, t)), on);
  float shine = exp(-pow((x + 0.27) * 9.0, 2.0)) * 0.3 - exp(-pow((x - 0.46) * 12.0, 2.0)) * 0.28;
  return c + shine * on;
}
void main() {
  vec2 uv = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y) / uView;
  vec3 c = uT <= 0.0 ? from(uv) : uT >= 1.0 ? to(uv) : uEffect < 0.5 ? melt(uv) : uEffect < 1.5 ? ripple(uv) : glass(uv);
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** Holds which slide is wanted and draws the way there. */
function createShow(sources: string[], effect: number, duration: number) {
  let target = 0;
  let stay = 0;
  let onDone = () => {};
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const p = createProgram(canvas, fullScreenVertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    redraw = again;
    let shown = target;
    let next = target;
    let t = 0;
    let age = 0;
    let lastAge = 0;
    let drawn = "";
    const pictures = loadTextures(gl, sources, again);
    gl.uniform1i(gl.getUniformLocation(p.program, "uTo"), 1);

    return {
      draw(f) {
        if (f.still) {
          if (pictures[target]) shown = next = target;
          t = age = 0;
        } else if (next !== shown) {
          // Hurry along when another slide is already waiting.
          t = Math.min(1, t + (f.dt / duration) * (next === target ? 1 : 3));
          if (t === 1) {
            shown = next;
            t = 0;
          }
        }
        if (next === shown && target !== shown && pictures[target]) {
          next = target;
          lastAge = age;
          age = 0;
        }
        const from = pictures[shown];
        const to = pictures[next] ?? from;
        if (!from || !to) return;
        if (stay && next === shown) {
          age += f.dt;
          if (age >= stay && f.dt) onDone();
        }
        root.style.setProperty("--slide-done", stay ? Math.min(1, age / stay).toFixed(3) : "1");

        // Nothing moved since the last frame: leave the picture as it is.
        const state = [shown, next, t, age, canvas.width, canvas.height].join();
        if (state === drawn) return;
        drawn = state;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, from.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, to.texture);
        const zoom = (seconds: number) => 1 - Math.min(seconds, 20) * 0.006;
        set("uView", [canvas.width, canvas.height]);
        set("uShape", [from.aspect, to.aspect]);
        set("uZoom", [zoom(next === shown ? age : lastAge), zoom(age)]);
        set("uT", t * t * (3 - 2 * t));
        set("uEffect", effect);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: p.dispose,
    };
  };
  return {
    setup,
    show(index: number) {
      target = index;
      redraw();
    },
    autoplay(seconds: number, done: () => void) {
      stay = seconds;
      onDone = done;
    },
  };
}

const control =
  "grid size-10 cursor-pointer place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none";

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function ShaderSlideshow({ label, slides, effect = "melt", interval = 6, duration = 1.5, className }: ShaderSlideshowProps) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const reduced = useReducedMotion();
  const count = slides.length;
  const canPlay = interval > 0 && count > 1 && !reduced;
  const playing = canPlay && !paused;
  const sources = slides.map((s) => s.src).join("\n");
  const show = React.useMemo(() => createShow(sources.split("\n"), effects[effect], duration), [sources, effect, duration]);
  const slide = slides[Math.min(index, count - 1)];

  React.useEffect(() => show.show(index), [show, index]);
  React.useEffect(() => show.autoplay(playing ? interval : 0, () => setIndex((i) => (i + 1) % count)), [show, playing, interval, count]);

  if (!slide) return null;
  const heading = <span key={index} className="block animate-[sd-slide-in_700ms_cubic-bezier(.2,.8,.2,1)_both] motion-reduce:animate-none">{slide.title}</span>;
  return (
    <section aria-roledescription="carousel" aria-label={label} className={cn("@container relative h-[clamp(26rem,62vh,44rem)] w-full overflow-hidden rounded-ui bg-black text-white", className)}>
      <style href="sd-shader-slideshow" precedence="default">{`@keyframes sd-slide-in { from { transform: translateY(105%) rotate(2deg); } }`}</style>
      {/* Shown until the shader starts, and instead of it where WebGL is missing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slide.src} alt={slide.alt} crossOrigin="anonymous" className="absolute inset-0 size-full object-cover" />
      <Scene setup={show.setup} pauseButton={false} maxDpr={1.5} className="absolute inset-0 rounded-none" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 p-5 @xl:p-8">
        <div aria-live={playing ? "off" : "polite"} className="min-w-0">
          {slide.caption && <p className="mb-2 text-sm">{slide.caption}</p>}
          <h3 className="display overflow-hidden pb-1 text-(length:--type-hero)">
            {slide.href ? (
              <a href={slide.href} className="underline-offset-8 hover:underline focus-visible:underline focus-visible:outline-none">
                {heading}
              </a>
            ) : (
              heading
            )}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="mr-2 flex">
            {slides.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show ${s.title}`}
                aria-current={i === index || undefined}
                className="group/dot cursor-pointer rounded-sm px-1 py-3 focus-visible:outline-2 focus-visible:outline-white"
              >
                <span className="block h-0.5 w-6 overflow-hidden rounded-full bg-white/45 group-hover/dot:bg-white/70">
                  {i === index && <Progress playing={playing} />}
                </span>
              </button>
            ))}
          </div>
          {canPlay && (
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play slideshow" : "Pause slideshow"} className={control}>
              <Icon d={paused ? "M5 3.5v9l7-4.5z" : "M5.5 4v8M10.5 4v8"} />
            </button>
          )}
          <button type="button" onClick={() => setIndex((index - 1 + count) % count)} aria-label="Previous slide" className={control}>
            <Icon d="M10 3.5 5.5 8l4.5 4.5" />
          </button>
          <button type="button" onClick={() => setIndex((index + 1) % count)} aria-label="Next slide" className={control}>
            <Icon d="M6 3.5 10.5 8 6 12.5" />
          </button>
        </div>
      </div>
    </section>
  );
}

/** The bar that fills while a slide is up. */
function Progress({ playing }: { playing: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    // The scene writes --slide-done on its own box, so copy it over while it counts.
    const bar = ref.current;
    const scene = bar?.closest("section")?.querySelector<HTMLElement>("[style*='--slide-done']");
    if (!bar || !scene || !playing) return;
    let frame = requestAnimationFrame(function tick() {
      bar.style.transform = `scaleX(${scene.style.getPropertyValue("--slide-done")})`;
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      bar.style.transform = "";
    };
  }, [playing]);
  return <span ref={ref} className="block h-full origin-left bg-white" />;
}
