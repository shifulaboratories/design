"use client";

/**
 * The Shifu mark in eighty solid pieces. They fly together when the page opens, part around the
 * pointer and burst on a click. Scrolling turns them into the keys of the keyboard that comes next, at the
 * exact size and place that keyboard is drawn.
 */
import * as React from "react";
import { keyboardKeys } from "@/components/ui/keyboard-3d";
import { clamp, lerp } from "@/lib/motion";
import { mix, Scene, seeded, type SceneSetup } from "@/lib/scene";
import { apply, createSolids, isDark, view, type Solid, type Turn, type Vec3 } from "@/lib/solids";

type Quat = [x: number, y: number, z: number, w: number];

const about = ([x, y, z]: Vec3, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};
const times = ([ax, ay, az, aw]: Quat, [bx, by, bz, bw]: Quat): Quat => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
/** Part of the way from `a` to upright. */
const upright = (a: Quat, t: number): Quat => {
  const side = a[3] < 0 ? -1 : 1;
  const q = [a[0] * (1 - t), a[1] * (1 - t), a[2] * (1 - t), lerp(a[3], side, t)];
  const long = Math.hypot(...q);
  return q.map((v) => v / long) as Quat;
};
const toTurn = ([x, y, z, w]: Quat): Turn => [
  [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
  [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
  [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
];
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The keyboard's camera, from components/ui/keyboard-3d.tsx. */
const YAW = -0.2;
const PITCH = 0.92;
const ZOOM = 3.4;
const LIFT = 0.06;

/** The mark, one unit from the middle to a tip. Its eight arms are 16 wide out of 100, as in the flat logo. */
const HALF = 0.16;
const HUB = HALF / Math.tan(Math.PI / 8);
const LONG = 4;
const GAP = 0.005;

type Piece = { home: Vec3; size: Vec3; arm: Quat; out: Vec3; far: number; key: number; axis: Vec3; wait: number; from: Vec3; push: Vec3; speed: Vec3 };

function cut(): Piece[] {
  const random = seeded(8);
  const pieces: Piece[] = [];
  const add = (home: Vec3, size: Vec3, angle: number, far: number) => {
    const axis: Vec3 = [random() - 0.5, random() - 0.5, random() - 0.5];
    const long = Math.hypot(...axis) || 1;
    const spread = random() * Math.PI * 2;
    pieces.push({
      home, size, far, key: 0,
      arm: about([0, 0, 1], angle),
      out: [Math.cos(angle), Math.sin(angle), 0],
      axis: axis.map((v) => v / long) as Vec3,
      wait: random(),
      from: [Math.cos(spread) * (2 + random() * 2), Math.sin(spread) * (2 + random() * 2), random() * 3 - 0.5],
      push: [0, 0, 0],
      speed: [0, 0, 0],
    });
  };
  const step = (1.03 - HUB) / LONG;
  for (let a = 0; a < 8; a++) {
    const angle = (a * Math.PI) / 4, c = Math.cos(angle), s = Math.sin(angle);
    for (let i = 0; i < LONG; i++)
      for (const z of [-0.5, 0.5]) {
        const x = HUB + (i + 0.5) * step;
        add([x * c, x * s, z * HALF], [step - GAP, HALF * 2, HALF - GAP], angle, (i + 1) / LONG);
      }
  }
  // The middle is the inner end of each arm, front and back. They overlap there, which fills the gaps between them.
  for (let a = 0; a < 8; a++)
    for (const z of [-0.5, 0.5]) {
      const angle = (a * Math.PI) / 4, x = HUB / 2 - 0.02;
      add([x * Math.cos(angle), x * Math.sin(angle), z * HALF], [HUB + 0.04 - GAP, HALF * 2, HALF - GAP], angle, 0);
    }
  // Pieces on the left of the mark become keys on the left.
  const across = pieces.map((_, i) => i).sort((a, b) => pieces[a].home[0] - pieces[b].home[0]);
  const order = keyboardKeys.map((_, i) => i).sort((a, b) => keyboardKeys[a].x - keyboardKeys[b].x);
  across.forEach((piece, i) => (pieces[piece].key = order[Math.floor((i / across.length) * order.length)]));
  return pieces;
}

/** Where to draw, in the scene's own pixels. */
type Spot = { x: number; y: number; width: number; height: number };

const mark =
  (flight: React.RefObject<number>, logo: React.RefObject<HTMLElement | null>, keyboard: React.RefObject<HTMLElement | null>): SceneSetup =>
  (canvas, root) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    const pieces = cut();
    const cameraBack = times(about([0, 1, 0], -YAW), about([1, 0, 0], -PITCH));
    const back = toTurn(cameraBack);
    let clock = 0;
    let blast = 0;
    let gone = 0;

    const spot = (el: HTMLElement | null): Spot => {
      const a = root.getBoundingClientRect(), b = el?.getBoundingClientRect() ?? a;
      return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, width: b.width, height: b.height };
    };

    return {
      draw(f) {
        const p = f.still ? 0 : flight.current;
        clock += f.dt;
        // Once the real keyboard has taken over there is nothing left to draw.
        gone = p >= 1 ? gone + f.dt : 0;
        if (gone > 0.6) {
          solids.draw(f, view(f, { height: 1 }), []);
          return;
        }
        const { accent, foreground, surface, background } = f.colors;
        const dark = isDark(f);
        const cap = dark ? mix(surface, foreground, 0.13) : mix(surface, { css: "", rgb: [1, 1, 1] }, 0.6);
        const tones = [cap.rgb, (dark ? mix(surface, foreground, 0.05) : mix(cap, foreground, 0.16)).rgb, accent.rgb];
        const shell = dark ? mix(background, foreground, 0.1).rgb : mix(foreground, surface, 0.12).rgb;

        // The camera looks through the middle of the mark, then through the middle of the keyboard.
        const a = spot(logo.current), b = spot(keyboard.current?.querySelector<HTMLElement>("[role=group]") ?? null);
        const move = smooth(clamp(p / 0.85));
        const far = Math.max(15, 24.5 / (b.width / b.height));
        const middle = { x: lerp(a.x, b.x, move), y: lerp(a.y, b.y - (LIFT * b.height) / 2, move) };
        const scale = (b.height * ZOOM) / 2;
        const unit = ((Math.min(a.width, a.height) / 2) * far) / scale;
        const camera = view({ ...f, width: b.width, height: b.height }, { height: (far * 2) / ZOOM, lens: (Math.atan(1 / ZOOM) * 360) / Math.PI, yaw: YAW, pitch: PITCH });
        const m = camera.matrix;
        for (let i = 0; i < 16; i += 4) {
          m[i] = m[i] * (b.width / f.width) + m[i + 3] * ((middle.x / f.width) * 2 - 1);
          m[i + 1] = m[i + 1] * (b.height / f.height) + m[i + 3] * (1 - (middle.y / f.height) * 2);
        }

        // It sways instead of spinning, so it always reads as the logo.
        const over = f.still ? 0 : f.pointer.over * (1 - move);
        const yaw = f.yaw + Math.sin(f.time * 0.5) * 0.28 + (f.pointer.x / f.width - 0.5) * 0.7 * over;
        const pitch = f.pitch + Math.sin(f.time * 0.37) * 0.1 + (f.pointer.y / f.height - 0.5) * 0.5 * over;
        const pose = times(times(cameraBack, times(about([1, 0, 0], pitch), about([0, 1, 0], yaw))), about([0, 0, 1], Math.sin(f.time * 0.23) * 0.12));
        const posed = toTurn(pose);

        const boxes: Solid[] = [];
        const pulse = (f.time % 6) / 1.5;
        const settled = f.still ? 1 : clamp((clock - 1.5) / 0.6);
        let apart = 0;
        const dt = Math.min(f.dt, 1 / 30);
        for (const piece of pieces) {
          const arrive = f.still ? 1 : 1 - (1 - clamp((clock - 0.1 - piece.wait * 0.5 - piece.far * 0.35) / 1.1)) ** 4;
          const leave = clamp((p - piece.wait * 0.22) / 0.78);
          const t = smooth(leave);

          // Near the pointer, pieces lift off and drift away from it. A spring brings them back.
          const beat = Math.exp(-(((pulse - piece.far * 0.8) * 4) ** 2)) * 0.05 * settled * (f.still ? 0 : 1);
          let goal: Vec3 = [piece.out[0] * beat * (piece.far ? 1 : 0), piece.out[1] * beat * (piece.far ? 1 : 0), 0];
          if (over > 0.01) {
            const at = apply(posed, piece.home), seen = apply([[back[0][0], back[1][0], back[2][0]], [back[0][1], back[1][1], back[2][1]], [back[0][2], back[1][2], back[2][2]]], at);
            const size = Math.min(a.width, a.height) / 2;
            const dx = a.x + seen[0] * size - f.pointer.x, dy = a.y - seen[1] * size - f.pointer.y;
            const near = Math.exp(-((Math.hypot(dx, dy) / (size * 0.42)) ** 2)) * over * settled;
            const long = Math.hypot(dx, dy) || 1;
            const give = piece.far ? 1 : 0.35;
            goal = [goal[0] + (dx / long) * near * 0.2, goal[1] - (dy / long) * near * 0.2, near * give * (0.25 + piece.wait * 0.45)];
          }
          if (blast) piece.speed = piece.speed.map((v, i) => v + (piece.out[i] * (0.6 + piece.far) * (piece.far ? 1 : 0.2) + piece.axis[i] * 0.9 + (i === 2 ? 0.9 : 0)) * 4.2) as Vec3;
          for (let i = 0; i < 3; i++) {
            piece.speed[i] += ((goal[i] - piece.push[i]) * 34 - piece.speed[i] * 6.5) * dt;
            piece.push[i] += piece.speed[i] * dt;
          }
          const loose = Math.hypot(...piece.push) + (1 - arrive) * 2;
          apart = Math.max(apart, loose);

          const local = piece.home.map((v, i) => (lerp(piece.from[i], v, arrive) + piece.push[i]) * unit) as Vec3;
          const start = apply(posed, local);
          const key = keyboardKeys[piece.key];
          const target: Vec3 = [key.x, 0.355, key.z];
          // On the way they swing out and towards the viewer.
          const arc = Math.sin(Math.PI * leave);
          const swing = apply(back, [piece.axis[0] * 3.4 * arc, piece.axis[1] * 2 * arc, (0.6 + piece.wait * 2.4) * arc]);
          const at = start.map((v, i) => lerp(v, target[i], t) + swing[i]) as Vec3;
          const tumble = about(piece.axis, loose * 2.2 + arc * 3);
          const turn = toTurn(times(upright(times(pose, piece.arm), t), tumble));
          const grow = f.still ? 1 : clamp((clock - 0.1 - piece.wait * 0.4) / 0.3);
          const full: Vec3 = [key.w - 0.09, 0.61, 0.91];
          const size = piece.size.map((v, i) => lerp(v * unit * grow, full[i], t)) as Vec3;
          const tone = tones[key.tone];
          const paint = clamp((leave - 0.5 - piece.wait * 0.15) / 0.2);
          boxes.push({
            at, size, turn,
            round: lerp(0.012 * unit, 0.09, t),
            // Deeper towards the middle, so the arms stand out.
            color: accent.rgb.map((v, i) => lerp(v * lerp(0.8, 1, piece.far), tone[i], paint)) as Vec3,
            metal: 0.6 * (1 - t),
            glow: Math.min(0.5, loose * 0.5) * (1 - paint),
          });
        }
        blast = 0;

        // A light inside the mark, seen through the gaps. It flattens into the keyboard's case.
        const flat = smooth(clamp((p - 0.3) / 0.6));
        const core = HALF * 1.5 * unit * (f.still ? 0 : clamp(apart * 5));
        if (core > 0.02 || flat > 0)
          boxes.push({
            at: [0, -0.49 * flat, 0],
            size: [lerp(core, 12.7, flat), lerp(core, 0.98, flat), lerp(core, 4.72, flat)],
            round: lerp(core / 2, 0.12, flat),
            color: accent.rgb.map((v, i) => lerp(lerp(v, 1, 0.35), shell[i], flat)) as Vec3,
            glow: 1 - flat,
          });

        solids.draw(f, camera, boxes, { reach: lerp(unit * 1.7, 7.5, move), shadow: 0 });
      },
      press() {
        blast = 1;
      },
      dispose: solids.dispose,
    };
  };

/** `flight` runs from 0, the mark, to 1, the keyboard. `logo` and `keyboard` mark where each one goes. */
export function MarkScene({ flight, logo, keyboard, className }: { flight: React.RefObject<number>; logo: React.RefObject<HTMLElement | null>; keyboard: React.RefObject<HTMLElement | null>; className?: string }) {
  const setup = React.useMemo(() => mark(flight, logo, keyboard), [flight, logo, keyboard]);
  return <Scene label="The Shifu logo in 3D. Click to break it apart, drag to turn it." setup={setup} drag yaw={-0.35} pitch={0.12} maxPitch={0.8} className={className} />;
}
