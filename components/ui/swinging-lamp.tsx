"use client";
/**
 * SwingingLamp: a lamp on a cord hung over your headline. Throw it, and every letter's shadow stretches and turns with the light. Click it to switch it off.
 *
 * Use when: a hero, launch or closing section has a short headline and wants drama without a photo.
 *
 * Usage:
 * ```tsx
 * <SwingingLamp>
 *   <h1 className="text-7xl font-semibold">Made by night</h1>
 *   <p>A studio for brands that like the dark.</p>
 * </SwingingLamp>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { createRope } from "@/lib/rope";
import { Scene, type SceneSetup } from "@/lib/scene";
import { createInputs, createPass, shaderInputs } from "@/lib/shader";

export type SwingingLampProps = {
  /** The headline and anything around it. All of its text casts shadows. */
  children: React.ReactNode;
  /** How far the text stands off the wall, from 0.2 to 1.5. Higher casts longer shadows. */
  depth?: number;
  /** Starts lit unless this is false. */
  defaultOn?: boolean;
  onToggle?: (on: boolean) => void;
  className?: string;
};

const fragment = `
uniform sampler2D uMask; uniform vec3 uLamp; uniform vec2 uAim; uniform float uOn, uDepth, uScale;
/** How much of the lamp a point on the wall can see past the letters. */
float seen(vec2 at) {
  vec2 to = uLamp.xy - at;
  float reach = 0.27 * uDepth, dither = hash(gl_FragCoord.xy), block = 0.0;
  for (int i = 0; i < 20; i++) {
    float s = (float(i) + dither) / 20.0;
    // Tight steps near the letter, wide ones far from it, blurring as they go.
    s = s * s * reach;
    vec2 q = (at + to * s) / uSize;
    block = max(block, textureLod(uMask, vec2(q.x, 1.0 - q.y), 0.3 + s * 15.0).r * (1.0 - smoothstep(0.3, 1.0, s / reach)));
  }
  return 1.0 - block;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  vec2 to = at - uLamp.xy;
  float far = length(to), unit = uScale;
  float along = dot(to, uAim) / max(far, 1.0);
  // The shade throws a cone, with a soft edge, and lets a little out of the top.
  float cone = smoothstep(0.18, 0.86, along);
  float fall = 1.0 / (1.0 + pow(far / (unit * 1.25), 2.0));
  float spill = exp(-far / (unit * 0.2)) * 0.5;
  float light = (cone * fall * 1.25 + spill) * uOn;
  float open = seen(at);
  float lit = light * mix(0.12, 1.0, open);
  // Rough plaster, picked out by light that skims it.
  float grain = (fbm(at * 0.055) - 0.5) * 0.10 + (noise(at * 0.7) - 0.5) * 0.045;
  vec2 lean = normalize(to + 0.001);
  float bump = fbm(at * 0.03 + lean * 0.12) - fbm(at * 0.03 - lean * 0.12);
  lit *= 1.0 + grain + bump * 0.3;
  vec3 warm = mix(vec3(1.0, 0.86, 0.66), uAccent, 0.22);
  vec3 c;
  if (uDark > 0.5) {
    c = uBackground * (0.55 + 0.25 * (1.0 - uOn)) + warm * lit * 0.62;
  } else {
    // By day the room is grey and the lamp brings back the paper's own white.
    vec3 room = uBackground * mix(vec3(0.86), vec3(0.56, 0.58, 0.64), uOn);
    c = room + (uBackground * 1.04 * mix(vec3(1.0), warm, 0.3) - room) * (1.0 - exp(-lit * 2.1));
  }
  // Dust hanging in the beam.
  float mote = smoothstep(0.985, 1.0, noise(at * 0.16 + vec2(uTime * 0.3, uTime * 0.21))) * light;
  paint(c + warm * mote * 0.25 + (cone * uOn * exp(-far / (unit * 0.9)) * 0.1) * warm);
}`;

/** Draws every word under \`root\` where the browser put it, white on black. */
function drawText(root: HTMLElement, box: DOMRect, ctx: CanvasRenderingContext2D, k: number) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const css = getComputedStyle(node.parentElement!);
    ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
    for (const word of node.textContent!.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const r = range.getBoundingClientRect();
      const m = ctx.measureText(word[0]);
      const text = css.textTransform === "uppercase" ? word[0].toUpperCase() : word[0];
      const y = (r.top - box.top) * k + ((r.height * k) - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      ctx.fillText(text, (r.left - box.left) * k, y);
    }
  }
}

function createLamp(depth: number, state: { on: boolean }) {
  let redraw = () => {};
  let nudge = 0;
  const setup: SceneSetup = (canvas, root, again) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    if (!pass) return null;
    redraw = again;
    const { gl } = pass;
    const inputs = createInputs(root);
    const lamp = root.querySelector<HTMLElement>("[data-lamp]")!, cord = root.querySelector<SVGPathElement>("[data-cord]")!, glow = root.querySelector<HTMLElement>("[data-glow]")!;
    const mask = gl.createTexture();
    const paper = document.createElement("canvas"), ctx = paper.getContext("2d")!;
    let sized = "";
    let rope = createRope({ points: 10, length: 100 });
    let length = 0, glowing = state.on ? 1 : 0, aim = 0, drawnAt = "";
    let hold: { x: number; y: number; moved: number } | null = null;
    let hand: [number, number] | null = null;

    const events = new AbortController();
    const on = { signal: events.signal };
    const local = (e: PointerEvent) => {
      const b = root.getBoundingClientRect(), k = root.clientWidth / (b.width || 1);
      return { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k };
    };
    lamp.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      hold = { ...local(e), moved: 0 };
      lamp.setPointerCapture(e.pointerId);
    }, on);
    lamp.addEventListener("pointermove", (e) => {
      if (!hold) return;
      const at = local(e);
      hold = { ...at, moved: hold.moved + Math.hypot(at.x - hold.x, at.y - hold.y) };
    }, on);
    for (const type of ["pointerup", "pointercancel"] as const)
      lamp.addEventListener(type, () => {
        // A throw isn't a click on the switch.
        if (hold && hold.moved > 6) lamp.dataset.thrown = "";
        else delete lamp.dataset.thrown;
        hold = null;
      }, on);

    return {
      draw(f) {
        const text = root.querySelector<HTMLElement>("[data-shader-text]");
        const box = root.getBoundingClientRect(), k = f.width / (box.width || 1);
        const spot = text?.getBoundingClientRect();
        const key = [f.width, f.height, spot && Math.round((spot.top - box.top) * k), spot && Math.round(spot.width * k), text?.textContent, document.fonts?.status].join();
        if (key !== sized) {
          sized = key;
          const most = Math.min(1, 1600 / f.width), scale = Math.min(f.dpr, 1.5) * most;
          Object.assign(paper, { width: Math.round(f.width * scale), height: Math.round(f.height * scale) });
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, paper.width, paper.height);
          ctx.scale(scale, scale);
          ctx.fillStyle = "#fff";
          if (text) drawText(text, box, ctx, k);
          gl.bindTexture(gl.TEXTURE_2D, mask);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        const want = `${f.width},${f.height}`;
        if (want !== drawnAt) {
          // It starts off centre and swings in, so the shadows move from the first second.
          const lean = f.still ? -0.34 : drawnAt ? 0 : -0.62;
          drawnAt = want;
          length = Math.max(70, f.height * 0.24);
          rope = createRope({ points: 10, length, from: [f.width / 2, -8, 0], along: [Math.sin(lean), Math.cos(lean), 0] });
          rope.pin(0, f.width / 2, -8);
          aim = -lean;
        }
        if (hold && !f.still) {
          const dx = hold.x - f.width / 2, dy = Math.max(10, hold.y) + 8, far = Math.hypot(dx, dy) || 1;
          const stretch = far > length ? (length + (far - length) * 0.08) / far : 1;
          const [x, y] = rope.point(9), ease = 1 - Math.exp(-f.dt * 22);
          const mx = (f.width / 2 + dx * stretch - x) * ease, my = (-8 + dy * stretch - y) * ease;
          rope.pin(9, x + mx, y + my);
          // The hand's speed, for when it lets go.
          if (f.dt) hand = [mx / f.dt, my / f.dt];
        } else if (hand) {
          rope.free(9);
          rope.push(9, clamp(hand[0], -2600, 2600), clamp(hand[1], -2600, 2600));
          hand = null;
        }
        if (nudge) rope.push(9, nudge, -Math.abs(nudge) * 0.2);
        nudge = 0;
        if (!f.still) rope.step(f.dt, { gravity: [0, f.height * 2.4, 0], keep: hold ? 0.1 : 0.74, stiff: 0.25 });
        const [x, y] = rope.point(9), [ax, ay] = rope.point(6);
        const lean = Math.atan2(x - ax, y - ay);
        aim = f.still ? lean : aim + (lean - aim) * (1 - Math.exp(-f.dt * 16));
        glowing = f.still ? +state.on : glowing + (+state.on - glowing) * (1 - Math.exp(-f.dt * (state.on ? 9 : 16)));
        // A bulb stutters as it comes on.
        const flicker = state.on && glowing < 0.9 && !f.still ? 0.45 + 0.55 * Math.abs(Math.sin(f.time * 47)) : 1;
        const power = glowing * flicker;

        lamp.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0) rotate(${(-aim).toFixed(4)}rad)`;
        glow.style.opacity = power.toFixed(3);
        let d = "";
        for (let i = 0; i < 10; i++) {
          const [px, py] = rope.point(i);
          d += `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`;
        }
        cord.setAttribute("d", d);
        // The bulb sits below the end of the cord.
        const down = 52;
        const bx = x + Math.sin(aim) * down, by = y + Math.cos(aim) * down;
        pass.use(null, {
          ...inputs.read(f),
          uLamp: [bx, f.height - by, 0],
          uAim: [Math.sin(aim), -Math.cos(aim)],
          uOn: power,
          uDepth: clamp(depth, 0.2, 1.5),
          uScale: Math.max(260, Math.min(f.width * 0.55, f.height)),
        }, { uMask: mask });
        pass.fill();
      },
      dispose() {
        events.abort();
        inputs.dispose();
        pass.dispose();
      },
    };
  };
  return {
    setup,
    swing(by: number) {
      nudge = by;
      redraw();
    },
    set(on: boolean) {
      state.on = on;
      redraw();
    },
  };
}

export function SwingingLamp({ children, depth = 0.8, defaultOn = true, onToggle, className }: SwingingLampProps) {
  const [on, setOn] = React.useState(defaultOn);
  const id = React.useId();
  const lamp = React.useMemo(() => createLamp(depth, { on: defaultOn }), [depth, defaultOn]);
  return (
    <Scene
      setup={lamp.setup}
      maxDpr={1.25}
      fallback={<div className="size-full bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_70%)]" />}
      className={cn("@container grid min-h-[34rem] w-full grid-cols-1 place-items-center bg-background", className)}
    >
      <div data-shader-text className="relative mx-6 mt-52 mb-14 text-center text-foreground">{children}</div>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
        <path data-cord="" fill="none" stroke="color-mix(in oklab, var(--foreground) 70%, var(--background))" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <button
        type="button"
        data-lamp=""
        aria-pressed={on}
        aria-label="Lamp"
        onClick={(e) => {
          if ("thrown" in e.currentTarget.dataset) return;
          lamp.set(!on);
          setOn(!on);
          onToggle?.(!on);
        }}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -700, ArrowRight: 700 }[e.key];
          if (!by) return;
          e.preventDefault();
          lamp.swing(by);
        }}
        className="absolute top-0 left-0 z-10 h-20 w-32 origin-top cursor-grab touch-none rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:cursor-grabbing"
      >
        <svg aria-hidden viewBox="0 0 128 80" className="size-full overflow-visible">
          <defs>
            <linearGradient id={`${id}-shade`} x1="0" x2="1">
              <stop offset="0" stopColor="color-mix(in oklab, var(--accent) 62%, black)" />
              <stop offset="0.3" stopColor="color-mix(in oklab, var(--accent) 82%, white)" />
              <stop offset="0.55" stopColor="var(--accent)" />
              <stop offset="1" stopColor="color-mix(in oklab, var(--accent) 50%, black)" />
            </linearGradient>
            <radialGradient id={`${id}-bulb`}>
              <stop offset="0" stopColor="white" />
              <stop offset="0.35" stopColor="white" stopOpacity="0.85" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="57" y="-2" width="14" height="13" rx="3.5" fill="color-mix(in oklab, var(--foreground) 65%, var(--background))" />
          <circle cx="64" cy="50" r="11" fill="color-mix(in oklab, var(--foreground) 22%, var(--background))" />
          <path d="M50 10h28c5 0 7 3 9 8 5 14 17 20 32 30 3 2 2 5-1 5H10c-3 0-4-3-1-5 15-10 27-16 32-30 2-5 4-8 9-8z" fill={`url(#${id}-shade)`} />
          <ellipse cx="64" cy="52.5" rx="54" ry="4.5" fill="color-mix(in oklab, var(--accent) 35%, black)" />
          <g data-glow="">
            <ellipse cx="64" cy="53" rx="51" ry="3.6" fill="white" opacity="0.92" />
            <circle cx="64" cy="55" r="38" fill={`url(#${id}-bulb)`} />
            <path d="M54 53a10 9 0 0 0 20 0z" fill="white" />
          </g>
        </svg>
      </button>
    </Scene>
  );
}
