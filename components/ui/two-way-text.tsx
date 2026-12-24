"use client";
/**
 * TwoWayText: one sculpture that reads as two different words. Seen from the front it says the first,
 * turned a quarter it says the second. Every letter is a single solid block carved to be both.
 *
 * Use when: a headline is about two sides of one thing, like before and after, yes and now, or a name and what it does.
 *
 * Usage:
 * ```tsx
 * <TwoWayText front="THINK" side="BUILD" />
 * ```
 */
import * as React from "react";
import { createFitter, distances, fieldTexture, LetteringScene, maskOf, springStep, type LetteringSceneProps, type Letter, type Layout } from "@/lib/lettering";
import type { SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { cn } from "@/lib/utils";

export type TwoWayTextProps = {
  /** The word seen from the front. Shown in capitals, so every letter fills the block. */
  front: string;
  /** The word seen from the side. Closest to the same length works best; three to seven letters each. */
  side: string;
  /** Seconds each word holds before the sculpture turns. 0 waits for a drag or a press. */
  hold?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

const QUARTER = Math.PI / 2;

const vertex = `
uniform vec2 uSize, uAt, uHalf;
out vec2 vAt;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vAt = corner * uHalf;
  vec2 p = uAt + vec2(vAt.x, -vAt.y);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}`;

// Each letter pair is a solid: the part of space that is inside the first letter seen along z
// and inside the second seen along x. Both outlines are exact, so both words read cleanly.
const fragment = `
in vec2 vAt;
uniform sampler2D uFront, uSide; uniform vec3 uBox; uniform vec2 uFrontBox, uSideBox, uTurn, uTip; uniform float uFloor, uSwing, uShare;
float letter(sampler2D map, vec2 p, vec2 box) {
  vec2 uv = p / box + 0.5, held = clamp(uv, 0.0, 1.0);
  return texture(map, vec2(held.x, 1.0 - held.y)).r + length((uv - held) * box);
}
vec2 both(vec3 p) { return vec2(letter(uFront, p.xy, uFrontBox), letter(uSide, vec2(-p.z, p.y), uSideBox)); }
float solid(vec3 p) { vec2 d = both(p); return max(d.x, d.y); }
void main() {
  mat3 tip = mat3(1, 0, 0, 0, uTip.x, -uTip.y, 0, uTip.y, uTip.x);
  mat3 spin = mat3(uTurn.x, 0, -uTurn.y, 0, 1, 0, uTurn.y, 0, uTurn.x);
  mat3 toBlock = spin * tip;
  vec3 dir = toBlock * vec3(0, 0, -1), eye = toBlock * vec3(vAt, 0.0);
  // Where the ray enters and leaves the block.
  vec3 inv = 1.0 / (dir + vec3(1e-5)), a = (-uBox - eye) * inv, b = (uBox - eye) * inv;
  vec3 near = min(a, b), far = max(a, b);
  float t = max(near.x, max(near.y, near.z)), end = min(far.x, min(far.y, far.z));
  float hit = 0.0, close = 1e3;
  if (t < end) for (int i = 0; i < 56; i++) {
    float d = solid(eye + dir * t);
    close = min(close, d);
    if (d < 0.12) { hit = 1.0; break; }
    t += max(d * 0.94, 0.35);
    if (t > end) break;
  }
  vec4 back = vec4(0.0);
  // A soft shadow on the ground under each block, seen when it tips.
  vec3 ground = eye + dir * ((-uFloor - eye.y) / min(dir.y, -1e-3));
  if (uTip.y > 0.02) {
    vec2 q = abs(ground.xz) / uBox.xz;
    back.a = smoothstep(1.5, 0.3, length(q)) * 0.3 * smoothstep(0.02, 0.2, uTip.y);
  }
  float alpha = hit > 0.5 ? 1.0 : smoothstep(0.9 / uDpr, 0.0, close);
  if (alpha <= 0.0) { color = back; return; }
  vec3 p = eye + dir * t;
  vec2 d = both(p); const float e = 0.6;
  // The wall we hit belongs to whichever letter is closer to its edge; a blend between them rounds the arris.
  vec2 gf = vec2(letter(uFront, p.xy + vec2(e, 0), uFrontBox) - letter(uFront, p.xy - vec2(e, 0), uFrontBox),
                 letter(uFront, p.xy + vec2(0, e), uFrontBox) - letter(uFront, p.xy - vec2(0, e), uFrontBox));
  vec2 zy = vec2(-p.z, p.y);
  vec2 gs = vec2(letter(uSide, zy + vec2(e, 0), uSideBox) - letter(uSide, zy - vec2(e, 0), uSideBox),
                 letter(uSide, zy + vec2(0, e), uSideBox) - letter(uSide, zy - vec2(0, e), uSideBox));
  float w = smoothstep(-1.6, 1.6, d.x - d.y);
  vec3 n = normalize(vec3(gf, 0.0) * w + vec3(0.0, gs.y, -gs.x) * (1.0 - w) + 1e-5);
  vec3 seen = n * toBlock;
  // Faces cut by the side word face the front, and the other way round: that gives each word its own colour.
  float own = smoothstep(0.3, 0.7, abs(n.z) / (abs(n.x) + abs(n.z) + 1e-3));
  // At rest the word reads as one flat colour with just a hint of its carving.
  own = mix(1.0 - uShare, own, smoothstep(0.0, 0.25, uSwing));
  vec3 paint = mix(uAccent, uForeground, own);
  vec3 sun = normalize(vec3(-0.45, 0.75, 0.62));
  float light = 0.56 + 0.5 * max(dot(seen, sun), 0.0) + 0.12 * seen.y;
  // Look back out along the normal: tight corners stay darker.
  float open = clamp(solid(p + n * 7.0) / 7.0, 0.0, 1.0);
  light *= 0.7 + 0.3 * open;
  light = mix(1.0, light, 0.12 + 0.88 * uSwing);
  vec3 halfway = normalize(sun + vec3(0, 0, 1));
  float shine = pow(max(dot(seen, halfway), 0.0), 40.0) * 0.28 * uSwing;
  vec3 c = paint * light + shine;
  // A near-black or near-white theme colour still needs form.
  c += (1.0 - dot(paint, vec3(0.333))) * (light - 0.62) * 0.2 * uSwing;
  c = clamp(c, 0.0, 1.0);
  color = vec4(c * alpha, alpha) + back * (1.0 - alpha);
}`;

type Plate = { texture: WebGLTexture; width: number; height: number };
type Block = { front: Letter | null; side: Letter | null; a: Plate; b: Plate; turn: number; speed: number };

const sculpture =
  (front: string, side: string, hold: number): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment, vertex);
    if (!pass) return null;
    const { gl } = pass;
    const options = { weight: 800, tracking: 0.07, fill: [0.88, 0.6] as [number, number] };
    const fit = createFitter(root, options);
    let layout: Layout | null = null;
    let plates = new Map<string, Plate>();
    let blocks: Block[] = [];
    let frontX: number[] = [], sideX: number[] = [];
    let cap = 0, middle = 0;
    let goal = 0, yaw = 0, rest = 0, held = true;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const build = (width: number, height: number, dpr: number) => {
      // Both words at the size that lets the longer one fit.
      const longer = fit(front, width, height).size < fit(side, width, height).size ? front : side;
      layout = fit(longer, width, height);
      const same = createFitter(root, { ...options, max: layout.size });
      const words = [same(front, width, height), same(side, width, height)];
      for (const p of plates.values()) gl.deleteTexture(p.texture);
      plates = new Map();
      const ascent = Math.max(...words.map((w) => w.bottom - w.top));
      cap = ascent;
      middle = height / 2;
      const pad = 6;
      const plate = (word: Layout, letter: Letter | null): Plate => {
        // A missing letter leaves a slim post, so the longer word still has something to be carved from.
        const id = letter?.char ?? "";
        const known = plates.get(id);
        if (known) return known;
        const wide = letter ? letter.width : cap * 0.32;
        const box = { x: (letter?.x ?? 0) - pad, y: word.top - pad, width: wide + pad * 2, height: cap + pad * 2 };
        const mask = maskOf(word, box, dpr, letter ? [letter] : []);
        if (!letter) mask.ink.forEach((_, i) => {
          const x = (i % mask.width) / dpr, y = Math.floor(i / mask.width) / dpr;
          mask.ink[i] = x > pad && x < wide + pad && y > pad && y < cap + pad ? 255 : 0;
        });
        const made = { texture: fieldTexture(gl, mask.width, mask.height, distances(mask)), width: mask.width / dpr, height: mask.height / dpr };
        plates.set(id, made);
        return made;
      };
      const count = Math.max(...words.map((w) => w.letters.length));
      const centres = (w: Layout) =>
        Array.from({ length: count }, (_, i) => {
          const c = w.letters[i];
          return c ? c.x + c.width / 2 : w.right + cap * 0.3 + (i - w.letters.length) * cap * 0.5;
        });
      [frontX, sideX] = words.map(centres);
      blocks = Array.from({ length: count }, (_, i) => {
        const a = words[0].letters[i] ?? null, b = words[1].letters[i] ?? null;
        return { front: a, side: b, a: plate(words[0], a), b: plate(words[1], b), turn: blocks[i]?.turn ?? 0, speed: 0 };
      });
    };

    const flip = () => {
      goal = goal > QUARTER / 2 ? 0 : QUARTER;
      rest = 0;
    };
    let size = "";
    return {
      press: flip,
      key: (key) => {
        if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
        flip();
        return true;
      },
      draw(f) {
        const now = fit(front, f.width, f.height).key;
        if (now !== size) build(f.width, f.height, f.dpr);
        size = now;
        // Dragging turns it by hand; letting go settles on the nearer word.
        const drag = -(f.yaw - yaw);
        yaw = f.yaw;
        if (Math.abs(drag) > 1e-4) {
          goal = Math.max(-0.25, Math.min(QUARTER + 0.25, goal + drag * 1.3));
          held = false;
          rest = 0;
        } else if (!held && (rest += f.dt) > 0.25) {
          goal = goal > QUARTER / 2 ? QUARTER : 0;
          held = true;
          rest = 0;
        } else if (hold > 0 && !f.still && (rest += f.dt) > hold + 1.4) flip();

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        blocks.forEach((b, i) => {
          // Each letter follows the one before it.
          const lead = i && !f.still ? blocks[i - 1].turn + (goal - blocks[i - 1].turn) * 0.45 : goal;
          // Held still it stands a few degrees off, so the second word shows in the sides.
          if (f.still) b.turn = goal > QUARTER / 2 ? QUARTER - 0.24 : 0.24;
          else [b.turn, b.speed] = springStep(b.turn, b.speed, lead, 46, 11, f.dt);
          const share = Math.max(0, Math.min(1, b.turn / QUARTER));
          const swing = Math.sin(share * Math.PI);
          const tip = swing * 0.3;
          const half = [(b.a.width / 2) * 1, (cap / 2) * 1.0, (b.b.width / 2) * 1];
          const reach = Math.hypot(half[0], half[2]) + 2;
          pass.use(null, {
            uSize: [f.width, f.height], uDpr: f.dpr, uAccent: f.colors.accent.rgb, uForeground: f.colors.foreground.rgb,
            uAt: [frontX[i] + (sideX[i] - frontX[i]) * share, middle], uHalf: [reach * 1.25, cap / 2 + reach * 0.45],
            uBox: [half[0], b.a.height / 2, half[2]], uFrontBox: [b.a.width, b.a.height], uSideBox: [b.b.width, b.b.height],
            uTurn: [Math.cos(b.turn), Math.sin(b.turn)], uTip: [Math.cos(tip), Math.sin(tip)], uFloor: cap / 2 + 2, uSwing: swing, uShare: share,
          }, { uFront: b.a.texture, uSide: b.b.texture });
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
      },
      dispose: pass.dispose,
    };
  };

export function TwoWayText({ front, side, hold = 2, as, className }: TwoWayTextProps) {
  const a = front.replace(/\s+/g, "").toUpperCase(), b = side.replace(/\s+/g, "").toUpperCase();
  const setup = React.useMemo(() => sculpture(a, b, hold), [a, b, hold]);
  return (
    <LetteringScene text={`${front}, ${side}`} as={as} setup={setup} drag maxPitch={0} className={cn("h-[clamp(16rem,38cqi,20rem)]", className)} />
  );
}
