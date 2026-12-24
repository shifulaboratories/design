"use client";
/**
 * FlipSequins: a sheet of two-sided sequins, like the ones on cushions and jackets. Stroke it and each
 * disc flips to its other side, so you can draw, write or uncover a picture, then brush it smooth again.
 *
 * Use when: a kids, fashion, party or gift page wants a surface people can't stop touching.
 *
 * Usage:
 * ```tsx
 * <FlipSequins text="Hello" backs={{ src: "/art/orbs.webp" }} fronts={{ color: "#c8ccd6" }} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, seeded, type LiveValue, type SceneSetup } from "@/lib/scene";
import { createPass } from "@/lib/shader";
import { drawOutline, sketch } from "@/lib/shapes";
import { drawCover, loadImage } from "@/lib/textures";

export type SequinSide = {
  /** Hex colour of the metal. Leave out both for the theme's accent. */
  color?: string;
  /** A picture spread over the sequins, one colour each. */
  src?: string;
};

export type FlipSequinsProps = {
  /** The side that shows at first. */
  fronts?: SequinSide;
  /** The side that strokes uncover. */
  backs?: SequinSide;
  /** Already written into the sequins with their backs. */
  text?: string;
  /** An SVG path to draw instead of text. */
  path?: string;
  viewBox?: string;
  /** Width of a sequin, in pixels. */
  size?: number;
  /** What it shows, for screen readers. */
  label?: string;
  className?: string;
};

const vertex = `
layout(location = 0) in vec2 aAt; layout(location = 1) in vec4 aFront; layout(location = 2) in vec4 aBack; layout(location = 3) in float aFlip;
uniform vec2 uSize, uLight; uniform float uDisc, uTime, uOver;
out vec2 vAt; out vec3 vDye, vNormal; out float vLift, vSeed, vEdge;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  // It hangs from a thread at its top, so it swings over like a page.
  float turn = aFlip * 3.14159 + (aFront.a - 0.5) * 0.16;
  float c = cos(turn), s = sin(turn);
  vec2 p = corner * uDisc;
  p.x += (aBack.a - 0.5) * p.y * 0.14;
  float y = (p.y - uDisc * 0.55) * c, z = -(p.y - uDisc * 0.55) * s;
  float near = 1.0 + z / 420.0;
  // Flipped discs lie the other way up, below the stitch, so both sides overlap like scales.
  vec2 at = aAt + vec2(p.x * near, y * near + uDisc * 0.55 * (1.0 - 2.0 * smoothstep(0.3, 0.7, aFlip)) + uDisc * 0.55 * 2.0 * smoothstep(0.3, 0.7, aFlip));
  vAt = corner; vLift = s; vSeed = aFront.a;
  vDye = c >= 0.0 ? aFront.rgb : aBack.rgb;
  // Each disc leans on the row below, tilted a little its own way.
  vec3 n = vec3((aFront.a - 0.5) * 0.3, 0.2 + (aBack.a - 0.5) * 0.3, 1.0);
  vNormal = normalize(vec3(n.x, n.y * abs(c) - s * sign(c) * 0.9, max(0.05, n.z * abs(c))));
  vEdge = aFlip;
  gl_Position = vec4(at / uSize * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `
in vec2 vAt; in vec3 vDye, vNormal; in float vLift, vSeed, vEdge;
uniform vec2 uSize, uLight; uniform float uDpr, uDisc, uTime, uOver;
out vec4 color;
void main() {
  float r = length(vAt), aa = fwidth(r);
  float a = smoothstep(1.0, 1.0 - aa * 1.6, r);
  if (a <= 0.0) discard;
  vec2 at = gl_FragCoord.xy / uDpr;
  // The little cup pressed into the middle of every sequin.
  float cup = smoothstep(0.86, 0.25, r);
  vec3 n = normalize(vNormal + vec3(vAt * 0.34 * (0.35 + cup), 0.0));
  // One big soft light above, and one that follows the hand.
  vec3 l = normalize(vec3((uSize * vec2(0.3, 1.15) - at) / uSize.y, 0.85));
  vec3 l2 = normalize(vec3((uLight - at) / uSize.y * 2.2, 0.55));
  float lit = max(dot(n, l), 0.0);
  float shine = pow(max(dot(reflect(-l, n), vec3(0, 0, 1)), 0.0), 9.0);
  float near = pow(max(dot(reflect(-l2, n), vec3(0, 0, 1)), 0.0), 12.0) * uOver;
  // The room slides over the discs in broad bands.
  float band = 0.5 + 0.5 * sin(n.x * 9.0 + n.y * 7.0 + at.x * 0.006 + at.y * 0.004 + uTime * 0.35);
  // A few of them flash at any moment.
  float flash = pow(max(0.0, sin(vSeed * 91.0 + uTime * (0.6 + vSeed) + n.x * 7.0 + at.x * 0.02)), 60.0);
  vec3 dye = vDye * vDye;
  vec3 c = dye * (0.24 + 0.62 * lit + 0.42 * band * band);
  c += (dye * 0.75 + 0.25) * (shine * 0.55 + near * 0.7) + vec3(1.0) * flash * 0.6 * smoothstep(0.75, 0.1, r);
  c *= 1.0 - 0.34 * smoothstep(0.7, 1.0, r);
  c += (dye * 0.5 + 0.4) * smoothstep(0.1, 0.0, abs(r - 0.9)) * smoothstep(0.0, 1.0, vAt.y) * 0.5;
  // The disc above throws a shadow over the top of this one.
  c *= 1.0 - 0.45 * smoothstep(0.35, 1.0, vAt.y * (vEdge > 0.5 ? -1.0 : 1.0) + 0.1) * (1.0 - vLift);
  float hole = length(vAt - vec2(0.0, 0.62 * (vEdge > 0.5 ? -1.0 : 1.0)));
  c *= 1.0 - 0.7 * smoothstep(0.13, 0.08, hole);
  c += vLift * 0.12 * dye;
  color = vec4(sqrt(clamp(c, 0.0, 1.0)) * a, a);
}`;

type Side = { color: string; src: string };

const sheet =
  (fronts: Side, backs: Side, mark: { text: string; path?: string; viewBox?: string }, size: number, orders: LiveValue<{ to: number; turn: number }>): SceneSetup =>
  (canvas, root, redraw) => {
    const pass = createPass(canvas, fragment, vertex);
    if (!pass) return null;
    const { gl } = pass;
    let count = 0;
    let across = 0;
    let gap = { x: 1, y: 1 };
    let places = new Float32Array(0);
    /** Where each disc is, how fast it turns and which side it should end up on. */
    let turn = new Float32Array(0);
    let speed = new Float32Array(0);
    let goal = new Float32Array(0);
    let wait = new Float32Array(0);
    let built = "";
    let order = orders.get().turn;
    let hand: { x: number; y: number } | null = null;
    let touched = false;
    const pictures: { front?: HTMLImageElement; back?: HTMLImageElement } = {};
    for (const [name, side] of [["front", fronts], ["back", backs]] as const)
      if (side.src)
        loadImage(side.src).then((image) => {
          pictures[name] = image;
          built = "";
          redraw();
        }, () => {});
    const buffers = [0, 1, 2, 3].map(() => gl.createBuffer());
    const bind = (slot: number, width: number, data: Float32Array) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[slot]);
      gl.bufferData(gl.ARRAY_BUFFER, data, slot === 3 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, width, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(slot, 1);
    };

    const lay = (width: number, height: number, font: string, accent: string, keep: boolean) => {
      // Fewer, larger discs on big screens, so there are never more than about nine thousand.
      const disc = Math.max(size, Math.sqrt((width * height) / 5600));
      gap = { x: disc * 0.92, y: disc * 0.66 };
      across = Math.ceil(width / gap.x) + 2;
      const rows = Math.ceil(height / gap.y) + 3;
      const old = goal;
      count = across * rows;
      [places, turn, speed, goal, wait] = [new Float32Array(count * 2), new Float32Array(count), new Float32Array(count), new Float32Array(count), new Float32Array(count)];
      const paint = (side: Side, image?: HTMLImageElement) => {
        const pen = sketch(across, rows);
        pen.fillStyle = side.color || accent;
        pen.fillRect(0, 0, across, rows);
        if (image) {
          // Draw at eight times the size first, so each disc gets the average colour of its patch.
          const big = sketch(across * 8, rows * 8);
          drawCover(big, image, 0, 0, across * 8, rows * 8);
          pen.imageSmoothingQuality = "high";
          pen.drawImage(big.canvas, 0, 0, across, rows);
        }
        return pen.getImageData(0, 0, across, rows).data;
      };
      const [front, back] = [paint(fronts, pictures.front), paint(backs, pictures.back)];
      const stencil = sketch(Math.round(width), Math.round(height));
      if (mark.path || mark.text) drawOutline(stencil, mark, font, 0.78, 900);
      const inside = stencil.getImageData(0, 0, stencil.canvas.width, stencil.canvas.height);
      const random = seeded(3);
      const sides = [new Float32Array(count * 4), new Float32Array(count * 4)];
      for (let row = 0, i = 0; row < rows; row++)
        for (let c = 0; c < across; c++, i++) {
          const x = (c + (row % 2 ? 0.5 : 0) - 0.5) * gap.x;
          // Lower rows first, so each row hangs over the one beneath it.
          const y = (row - 1) * gap.y;
          places.set([x, y], i * 2);
          const pixel = ((rows - 1 - row) * across + c) * 4;
          for (const [s, data] of [[0, front], [1, back]] as const) sides[s].set([data[pixel] / 255, data[pixel + 1] / 255, data[pixel + 2] / 255, random()], i * 4);
          const [sx, sy] = [Math.round(x), Math.round(height - y)];
          const marked = sx >= 0 && sy >= 0 && sx < inside.width && sy < inside.height && inside.data[(sy * inside.width + sx) * 4 + 3] > 127;
          goal[i] = keep && old.length === count ? old[i] : marked ? 1 : 0;
          turn[i] = goal[i];
        }
      // The cloth they are sewn to is a dark shade of the front.
      cloth = [0, 1, 2].map((k) => (front[k] / 255) * 0.26);
      bind(0, 2, places);
      bind(1, 4, sides[0]);
      bind(2, 4, sides[1]);
      return disc;
    };
    let disc = size;
    let cloth = [0.03, 0.03, 0.04];

    /** Strokes the sheet from a to b. Going down turns the backs up, going up smooths them. */
    const stroke = (a: { x: number; y: number }, b: { x: number; y: number }, wide: number, to: number) => {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const long = dx * dx + dy * dy || 1;
      const reach = wide + gap.y;
      const [low, high] = [Math.floor((Math.min(a.y, b.y) - reach) / gap.y) + 1, Math.ceil((Math.max(a.y, b.y) + reach) / gap.y) + 1];
      for (let i = Math.max(0, low * across); i < Math.min(count, (high + 1) * across); i++) {
        const [px, py] = [places[i * 2] - a.x, places[i * 2 + 1] - a.y];
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / long));
        const far = Math.hypot(px - dx * t, py - dy * t);
        if (far < wide * (0.82 + ((i * 7919) % 97) / 270) && goal[i] !== to) {
          goal[i] = to;
          wait[i] = ((i * 31) % 17) * 0.004;
        }
      }
    };

    const events = new AbortController();
    const local = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const k = root.clientWidth / (box.width || 1);
      return { x: (e.clientX - box.left) * k, y: root.clientHeight - (e.clientY - box.top) * k };
    };
    let up = 0;
    root.addEventListener("pointermove", (e) => {
      const at = local(e);
      if (hand) {
        // Which way the hand moves decides the side, and a sideways stroke keeps the last one.
        up = up * 0.7 + (at.y - hand.y) * 0.3;
        if (Math.hypot(at.x - hand.x, at.y - hand.y) < 260) stroke(hand, at, Math.max(16, size * 2), up > 1.2 ? 0 : 1);
      }
      hand = at;
      touched = true;
      redraw();
    }, { signal: events.signal });
    root.addEventListener("pointerleave", () => void (hand = null), { signal: events.signal });
    root.addEventListener("pointerdown", (e) => {
      hand = local(e);
      up = 0;
    }, { signal: events.signal });

    return {
      draw(f) {
        const look = f.colors.accent.css;
        const key = `${Math.round(f.width)}x${Math.round(f.height)} ${f.font} ${document.fonts?.status} ${look}`;
        if (key !== built) {
          disc = lay(f.width, f.height, f.font, look, touched);
          built = key;
        }
        if (orders.get().turn !== order) {
          order = orders.get().turn;
          touched = true;
          const { to } = orders.get();
          // One long brush from top to bottom.
          for (let i = 0; i < count; i++) {
            goal[i] = to;
            wait[i] = (1 - places[i * 2 + 1] / f.height) * 0.7 + ((i * 7919) % 97) * 0.0012;
          }
        }
        // Until someone touches it, a finger drifts over the sheet and draws a slow wave.
        if (!touched && !f.still && !mark.text && !mark.path) {
          const at = (t: number) => ({ x: f.width * (0.5 + 0.42 * Math.sin(t * 0.9)), y: f.height * (0.5 + 0.3 * Math.sin(t * 2.3 + 0.5)) });
          stroke(at(f.time - f.dt), at(f.time), Math.max(16, size * 2.2), Math.cos(f.time * 0.45) > 0 ? 1 : 0);
        }
        for (let i = 0; i < count; i++) {
          if (f.still) turn[i] = goal[i];
          else if (turn[i] !== goal[i]) {
            if ((wait[i] -= f.dt) > 0) continue;
            speed[i] += ((goal[i] - turn[i]) * 210 - speed[i] * 17) * f.dt;
            turn[i] = Math.max(-0.08, Math.min(1.08, turn[i] + speed[i] * f.dt));
            if (Math.abs(goal[i] - turn[i]) < 0.002 && Math.abs(speed[i]) < 0.05) [turn[i], speed[i]] = [goal[i], 0];
          }
        }
        bind(3, 1, turn);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const over = f.still ? 0 : f.pointer.over;
        pass.use(null, {
          uSize: [f.width, f.height],
          uDpr: f.dpr,
          uTime: f.time,
          uDisc: disc * 0.56,
          uOver: over,
          uLight: [f.pointer.x, f.height - f.pointer.y],
        });
        const [r, g, b] = cloth;
        gl.clearColor(r, g, b, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      },
      dispose() {
        events.abort();
        pass.dispose();
      },
    };
  };

export function FlipSequins({ fronts = {}, backs = { color: "#d9dce4" }, text = "", path, viewBox, size = 13, label, className }: FlipSequinsProps) {
  const [orders] = React.useState(() => liveValue({ to: 0, turn: 0 }));
  const [flipped, setFlipped] = React.useState(false);
  const look = JSON.stringify([
    { color: fronts.color ?? "", src: fronts.src ?? "" },
    { color: backs.color ?? "", src: backs.src ?? "" },
    { text, path, viewBox },
    size,
  ]);
  const setup = React.useMemo(() => {
    const [a, b, mark, wide] = JSON.parse(look);
    return sheet(a, b, mark, wide, orders);
  }, [look, orders]);
  return (
    <Scene
      setup={setup}
      maxDpr={2}
      label={label ?? (text ? `Sequins that spell ${text}` : "Two-sided sequins")}
      className={cn("aspect-[4/3] w-full touch-pan-y bg-accent", className)}
    >
      <button
        type="button"
        onClick={() => {
          orders.set({ to: flipped ? 0 : 1, turn: orders.get().turn + 1 });
          setFlipped(!flipped);
        }}
        className="absolute bottom-3 left-3 z-20 h-8 cursor-pointer rounded-control border border-border bg-surface px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Flip them all
      </button>
    </Scene>
  );
}
