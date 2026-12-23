"use client";
/**
 * PortalHero: a doorway in a plain wall with somewhere bright behind it. Scrolling walks you through into the page.
 *
 * Use when: the message is a way in, such as a waitlist, a new product world, a venue or an exhibition.
 *
 * Usage:
 * ```tsx
 * <PortalHero title="Come on in." beyond={<img src="/terrace.jpg" alt="" className="size-full object-cover" />}>
 *   <h3>You found the good part.</h3>
 * </PortalHero>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, phase, useScrollScene } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, mix, type SceneSetup } from "@/lib/scene";

export type PortalHeroProps = {
  title: string;
  as?: "h1" | "h2" | "h3";
  description?: string;
  /** Buttons or links on the wall, under the text. */
  actions?: React.ReactNode;
  /** What is on the other side: a picture, video or scene. It should fill its box. */
  beyond: React.ReactNode;
  /** Shown once you are through. */
  children?: React.ReactNode;
  /** Shape of the doorway. */
  shape?: "arch" | "door" | "round";
  /** How long the walk takes, in screen heights. */
  screens?: number;
  className?: string;
};

/** Where the walk starts, in metres from the wall, and where the eye line sits on screen, from the top. */
const START = 7;
const EYE = 0.57;
/** Share of the screen above the doorway, where the text goes. */
const ABOVE = 0.37;
const LENS = 1.62;
const distance = (p: number) => {
  const t = clamp(p / 0.82);
  // Slow to set off, quick through the doorway.
  return START - (START + 1.1) * (t * t * (1.9 - 0.9 * t));
};

const fragment = `
uniform vec2 uView; uniform float uDpr, uFar, uShape, uDark; uniform vec2 uLook; uniform vec3 uWall, uFloor, uLight;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const float DEEP = 0.75;
/** Distance to the edge of the opening on the wall: negative inside it. The floor is y = 0. */
float door(vec2 p) {
  p.x = abs(p.x);
  if (uShape > 1.5) return length(p - vec2(0.0, 1.28)) - 1.18;
  if (uShape > 0.5) { vec2 q = vec2(p.x, abs(p.y - 1.2)) - vec2(0.72, 1.2) + 0.04; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.04; }
  float d = p.y < 1.55 ? p.x - 0.82 : length(p - vec2(0.0, 1.55)) - 0.82;
  return max(d, -p.y);
}
/** Daylight that falls through the opening onto a point in the room, softer further from it. */
float beam(vec3 p) {
  vec2 slant = vec2(-0.34, 0.62);
  vec2 q = p.xy + slant * p.z;
  return smoothstep(0.05 + p.z * 0.09, -0.05 - p.z * 0.05, door(q)) * exp(-p.z * 0.2);
}
void main() {
  vec2 s = (gl_FragCoord.xy / uDpr - vec2(0.5, 1.0 - ${EYE}) * uView) / uView.y;
  vec3 eye = vec3(uLook.x * 0.5, 1.45 + uLook.y * 0.2, uFar);
  vec3 ray = vec3(s - uLook * vec2(0.5, 0.2) * ${LENS} / max(uFar, 1.4), -${LENS});
  float grain = (hash(gl_FragCoord.xy) - 0.5) * 0.014;
  vec3 c; 
  float toWall = eye.z > 0.0 ? eye.z / ${LENS} : 0.0;
  float toFloor = ray.y < 0.0 ? -eye.y / ray.y : 1e5;
  vec3 at = eye + ray * toWall;
  float edge = door(at.xy);
  if (eye.z > 0.0 && toFloor < toWall) {
    vec3 p = eye + ray * toFloor;
    float lit = beam(p);
    float near = exp(-p.z * 0.55);
    float boards = smoothstep(0.012, 0.0, abs(fract(p.x * 1.1 + 0.5) - 0.5) * 0.9 - 0.0) * 0.06;
    c = uFloor * (0.62 + 0.3 * exp(-length(p.xz * vec2(0.5, 0.35)) * 0.6) - boards) * (1.0 - 0.35 * near * smoothstep(0.0, 0.8, abs(p.x) - 0.6));
    c += uLight * uFloor * lit * mix(0.62, 0.95, uDark);
    // A dim mirror of the doorway on polished floor.
    vec2 back = vec2(p.x + ray.x / ${LENS} * p.z, -(p.y + ray.y / ${LENS} * p.z));
    c += uLight * smoothstep(0.12, -0.2, door(back)) * 0.1 * exp(-p.z * 0.25);
    color = vec4(c + grain, 1.0);
    return;
  }
  if (eye.z > 0.0 && edge > 0.0) {
    float plaster = noise(at.xy * 5.0) * 0.5 + noise(at.xy * 23.0) * 0.3 + noise(at.xy * 90.0) * 0.2;
    float wash = 0.86 + 0.16 * exp(-length((at.xy - vec2(0.0, 1.9)) * vec2(0.28, 0.34)));
    c = uWall * (wash + (plaster - 0.5) * 0.045);
    // Light leaks around the opening, and the wall meets the floor in shadow.
    c += uLight * uWall * exp(-edge * 3.2) * mix(0.07, 0.3, uDark);
    c *= 1.0 - 0.22 * exp(-at.y * 5.0);
    c *= 1.0 - 0.3 * exp(-edge * 70.0);
    color = vec4(c + grain, 1.0);
    return;
  }
  // Inside the thickness of the wall: walk along the ray until it leaves by the far side or meets the edge.
  vec3 p = at;
  if (p.z < -DEEP) { color = vec4(0.0); return; }
  float shrink = length(ray.xy) / ${LENS};
  for (int i = 0; i < 40; i++) {
    float room = -door(p.xy);
    if (room < 0.0015) {
      vec2 e = vec2(0.002, 0.0);
      vec2 n = -normalize(vec2(door(p.xy + e.xy) - door(p.xy - e.xy), door(p.xy + e.yx) - door(p.xy - e.yx)) + 1e-5);
      float deep = clamp(-p.z / DEEP, 0.0, 1.0);
      float side = 0.55 + 0.45 * dot(n, normalize(vec2(0.55, -0.75)));
      c = uWall * (0.5 + 0.28 * side) + uLight * uWall * pow(deep, 1.4) * (0.35 + 0.75 * side);
      if (n.y > 0.7) c = uFloor * 0.72 + uLight * uFloor * (0.35 + 0.6 * deep);
      c *= 0.75 + 0.25 * smoothstep(0.0, 0.06, -p.z);
      color = vec4(c + grain, 1.0);
      return;
    }
    p += ray / ${LENS} * max(room / max(shrink, 0.02), 0.004);
    if (p.z < -DEEP) break;
  }
  color = vec4(0.0);
}`;

const room = (walk: { current: number; redraw: () => void }, shape: number): SceneSetup => (canvas, _root, redraw) => {
  const made = createProgram(canvas, fullScreenVertex, fragment);
  if (!made) return null;
  const { gl, set, dispose } = made;
  walk.redraw = redraw;
  return {
    draw(f) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const far = distance(walk.current);
      if (far < -0.8) return;
      const { surface, background, foreground } = f.colors;
      const [r, g, b] = background.rgb;
      const dark = r * 0.3 + g * 0.6 + b * 0.1 < 0.4;
      set("uView", [f.width, f.height]);
      set("uDpr", f.dpr);
      set("uFar", far);
      set("uShape", shape);
      set("uDark", dark ? 1 : 0);
      const over = f.still ? 0 : f.pointer.over * clamp(far / 3);
      set("uLook", [(f.pointer.x / f.width - 0.5) * over, (0.5 - f.pointer.y / f.height) * over]);
      set("uWall", dark ? mix(surface, foreground, 0.04).rgb : mix(background, surface, 0.5).rgb);
      set("uFloor", dark ? mix(surface, foreground, 0.1).rgb : mix(background, foreground, 0.13).rgb);
      set("uLight", [1, 0.86, 0.7]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      walk.redraw = () => {};
      dispose();
    },
  };
};

const shapes = ["arch", "door", "round"] as const;

export function PortalHero({ title, as: Heading = "h2", description, actions, beyond, children, shape = "arch", screens = 3.4, className }: PortalHeroProps) {
  const ref = React.useRef<HTMLElement>(null);
  const [walk] = React.useState(() => ({ current: 0, redraw: () => {} }));
  const setup = React.useMemo(() => room(walk, shapes.indexOf(shape)), [walk, shape]);
  const [through, setThrough] = React.useState(false);

  const scrollTo = useScrollScene(ref, {
    rest: 0,
    onProgress: (p) => {
      // eslint-disable-next-line react-hooks/immutability -- a value for the canvas to read, never rendered
      walk.current = p;
      walk.redraw();
      const far = distance(p);
      // The text is painted on the wall, so it grows with it.
      ref.current?.style.setProperty("--near", (START / Math.max(far, 0.35)).toFixed(3));
      setThrough(far < 0.4);
    },
  });

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--near": 1, "--screens": screens, "--end": phase(0.8, 0.96) } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <div className="@container sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip motion-reduce:static motion-reduce:h-auto">
        <div className="absolute inset-0 overflow-clip motion-reduce:relative motion-reduce:h-[var(--scroll-view,100svh)]">
          <div style={{ transform: "scale(calc(1 + var(--p) * 0.16))" }} className="absolute inset-0 origin-[50%_57%] motion-reduce:transform-none!">
            {beyond}
          </div>
          <Scene
            setup={setup}
            maxDpr={1.5}
            className={cn("absolute! inset-0 rounded-none! [&>button]:motion-reduce:hidden", through && "pointer-events-none opacity-0")}
          >
            <div
              onFocus={() => scrollTo(0)}
              style={{ transform: "scale(var(--near))", transformOrigin: `50% ${(EYE / ABOVE) * 100}%`, height: `${ABOVE * 100}%` }}
              className="absolute inset-x-0 top-0 flex flex-col items-center justify-center gap-3 px-5 text-center motion-reduce:transform-none!"
            >
              <Heading className="display max-w-3xl text-(length:--type-hero) text-balance">{title}</Heading>
              {description && <p className="max-w-lg leading-relaxed text-pretty text-foreground">{description}</p>}
              {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
            </div>
          </Scene>
        </div>
        {children && (
          <div
            onFocus={() => scrollTo(1)}
            style={{ transform: "translateY(calc((1 - var(--end)) * 102%))" }}
            className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background from-35% via-background/75 to-transparent px-5 pt-32 pb-10 motion-reduce:static motion-reduce:transform-none! motion-reduce:bg-none motion-reduce:pt-10 @3xl:px-12"
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
