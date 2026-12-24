"use client";

/**
 * YarnToJumper: a ball of yarn unwinds and knits itself into a jumper, one stitch at a time, with your own pattern across the chest.
 *
 * Use when: the point is craft and patience, such as a clothing brand, a maker's shop, a slow product or "built by hand".
 *
 * Usage:
 * ```tsx
 * <YarnToJumper
 *   pattern={["..#...#..", ".#######.", "..#####..", "....#...."]}
 *   chapters={[{ title: "One kilometre of wool." }, { title: "Row by row." }, { title: "And it's done." }]}
 * />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { alpha, begin2d, mix, type SceneColor, type SceneSetup } from "@/lib/scene";
import { changes, ease, lean, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type YarnToJumperProps = {
  /** The motif knitted across the chest, top row first. "#" is the second colour, "+" the third, anything else the main one. It repeats sideways. */
  pattern?: string[];
  /** Three chapters: the ball, the knitting and the jumper. */
  chapters: Chapter[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

const TAU = Math.PI * 2;
/** The jumper on its grid: rows from the hem up, and half its width with the sleeves out. */
const ROWS = 66;
const HALF = 37;
/** Stitches are wider than they are tall. */
const TALL = 0.84;
const hue = (r: number, g: number, b: number): SceneColor => ({ css: `rgb(${r} ${g} ${b})`, rgb: [r / 255, g / 255, b / 255] });
const CREAM = hue(255, 246, 226);
const WOOD = hue(214, 164, 104);

const hearts = ["............", "..##...##...", ".####.####..", ".#########..", ".#########..", "..#######...", "...#####....", "....###.....", ".....#......", "............"];

type Stitch = { x: number; row: number; color: 0 | 1 | 2; rib: boolean };

/** Which stitches the jumper is made of, in the order they are knitted: back and forth, from the hem. */
function cast(pattern: string[]): Stitch[] {
  const list: Stitch[] = [];
  const wide = Math.max(1, ...pattern.map((r) => r.length));
  const chest = 43;
  for (let row = 0; row < ROWS; row++) {
    const v = row / (ROWS - 1);
    const line: Stitch[] = [];
    for (let x = -HALF; x <= HALF; x++) {
      const far = Math.abs(x);
      const shoulder = 0.955 - Math.max(0, far - 8) * 0.0095;
      // The neckline dips in the middle, with a ribbed collar above it.
      const neckline = 0.94 - 0.07 * Math.sqrt(Math.max(0, 1 - (far / 9.5) ** 2));
      const collar = far <= 9 && v > neckline && v <= neckline + 0.062;
      const body = far <= 19 && v <= shoulder && (far > 9 || v <= neckline);
      const arm = (v - 0.1) / 0.78, centre = lerp(32, 17.5, arm), thick = lerp(4.3, 6.4, arm);
      const sleeve = v >= 0.1 && v <= shoulder && far >= centre - thick && far <= centre + thick;
      if (!body && !sleeve && !collar) continue;
      const cuff = !body && v < 0.19, hem = body && row < 7;
      const rib = cuff || hem || (collar);
      const from = Math.round(chest - row), mark = pattern[from]?.[(((x + Math.floor(wide / 2)) % wide) + wide) % wide];
      const stripe = (row === chest + 3 || row === chest - pattern.length - 3) && !cuff;
      line.push({ x, row, rib, color: rib ? 0 : stripe ? 1 : mark === "#" ? 1 : mark === "+" ? 2 : 0 });
    }
    list.push(...(row % 2 ? line.reverse() : line));
  }
  return list;
}

/** One knitted stitch: two plump strands leaning together into a V. */
function stitch(color: SceneColor, size: number, rib: boolean) {
  const w = Math.ceil(size * 1.24), h = Math.ceil(size * 1.62);
  const s = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const c = s.getContext("2d")!;
  const dark = mix(color, hue(24, 10, 20), 0.42), light = mix(color, hue(255, 250, 240), 0.32);
  c.translate(w / 2, h / 2);
  c.scale(size, size);
  c.lineCap = "round";
  for (const side of [-1, 1]) {
    const strand = (wide: number, paint: string, dx = 0, dy = 0) => {
      c.strokeStyle = paint;
      c.lineWidth = wide;
      c.beginPath();
      c.moveTo(side * 0.33 + dx, -0.42 + dy);
      c.quadraticCurveTo(side * 0.34 + dx, 0.02 + dy, side * 0.13 + dx, 0.4 + dy);
      c.stroke();
    };
    strand(0.46, dark.css);
    strand(0.36, mix(color, dark, rib && side > 0 ? 0.35 : 0).css);
    strand(0.13, alpha(light, rib ? 0.45 : 0.75), -0.07, -0.04);
    // The twist of the yarn.
    c.strokeStyle = alpha(dark, 0.42);
    c.lineWidth = 0.035;
    for (let i = 0; i < 4; i++) {
      const y = -0.36 + i * 0.22, x = side * (0.34 - Math.max(0, y + 0.1) * 0.42);
      c.beginPath();
      c.moveTo(x - 0.14, y + 0.06);
      c.lineTo(x + 0.13, y - 0.07);
      c.stroke();
    }
  }
  return s;
}

/** A ball of yarn: bundles of strands, each wound its own way, around a ball. */
function wind(color: SceneColor, size: number) {
  const s = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const c = s.getContext("2d")!;
  const dark = mix(color, hue(24, 10, 20), 0.5), light = mix(color, hue(255, 250, 240), 0.3);
  const r = size / 2;
  c.translate(r, r);
  c.scale(r, r);
  c.beginPath();
  c.arc(0, 0, 0.985, 0, TAU);
  c.clip();
  c.fillStyle = dark.css;
  c.fillRect(-1, -1, 2, 2);
  c.lineCap = "round";
  const bundles = [[0.2, 0.9], [1.3, 0.72], [2.35, 0.8], [0.75, 0.42], [2.9, 0.5], [1.85, 0.3], [0.1, 0.16]];
  for (const [turn, lift] of bundles) {
    c.save();
    c.rotate(turn);
    for (let i = 0; i < 9; i++) {
      // Lines of latitude, seen at a slant.
      const at = -0.44 + i * 0.11 + lift * 0.62, across = Math.sqrt(Math.max(0, 1 - at * at)), bow = 0.3 * across;
      const path = (wide: number, paint: string, d = 0) => {
        c.strokeStyle = paint;
        c.lineWidth = wide;
        c.beginPath();
        c.moveTo(-across, at + d);
        c.quadraticCurveTo(0, at + bow * 1.6 + d, across, at + d);
        c.stroke();
      };
      path(0.118, dark.css);
      path(0.092, color.css);
      path(0.03, alpha(light, 0.7), -0.018);
    }
    c.restore();
  }
  return s;
}

const knitting =
  (pattern: string[]) =>
  (story: StoryState): SceneSetup =>
  (canvas) => {
    const c = canvas.getContext("2d");
    if (!c) return null;
    const changed = changes();
    const stitches = cast(pattern);
    const cloth = document.createElement("canvas");
    const k = cloth.getContext("2d")!;
    let made = "";
    let stamps: HTMLCanvasElement[] = [];
    let ball: HTMLCanvasElement | null = null;
    let inked: unknown = null;

    return {
      draw(f) {
        if (!changed(f, story) && inked === f.colors) return;
        const { accent, foreground, background } = f.colors;
        const p = story.current;
        const space = room(f, story);
        const look = lean(f);
        const cell = Math.min((space.width * 0.93) / (HALF * 2 + 2), (space.height * 0.8) / (ROWS * TALL));
        const px = Math.max(3, Math.round(cell * f.dpr * 10) / 10);
        const second = mix(CREAM, accent, 0.03), third = mix(accent, hue(30, 20, 40), 0.55);
        if (inked !== f.colors || made !== String(px)) {
          inked = f.colors;
          made = String(px);
          stamps = [accent, second, third].flatMap((color) => [stitch(color, px, false), stitch(color, px, true)]);
          ball = wind(accent, Math.round(Math.min(720, space.height * f.dpr * 0.7)));
        }
        const work = clamp((p - 0.12) / 0.7);
        const done = Math.round(work * stitches.length);
        const finished = ease(p, 0.84, 0.94);
        const wide = (HALF * 2 + 3) * px, high = (ROWS + 2) * px * TALL;
        const spot = ({ x, row }: Stitch): [number, number] => [(x + HALF + 1.5) * px, high - (row + 1.1) * px * TALL];

        // The cloth so far, on its own canvas so it can be shaded in one go.
        const [cw, ch] = [Math.ceil(wide), Math.ceil(high)];
        if (cloth.width !== cw || cloth.height !== ch) Object.assign(cloth, { width: cw, height: ch });
        else k.clearRect(0, 0, cw, ch);
        for (let i = 0; i < done; i++) {
          const s = stitches[i], img = stamps[s.color * 2 + (s.rib && s.x % 2 ? 1 : 0)];
          const [x, y] = spot(s);
          k.drawImage(img, x - img.width / 2, y - img.height / 2);
        }
        k.globalCompositeOperation = "source-atop";
        const middle = (HALF + 1.5) * px;
        // Round sides, and the shade a sleeve throws.
        for (const side of [-1, 1]) {
          const edge = k.createLinearGradient(middle + side * 10 * px, 0, middle + side * 20 * px, 0);
          edge.addColorStop(0, "rgb(25 5 25 / 0)");
          edge.addColorStop(1, "rgb(25 5 25 / 0.3)");
          k.fillStyle = edge;
          k.beginPath();
          k.rect(side < 0 ? middle - 20 * px : middle, high * 0.36, 20 * px, high * 0.64);
          k.fill();
          const arm = k.createLinearGradient(middle + side * 18 * px, 0, middle + side * 38 * px, high * 0.2);
          arm.addColorStop(0, "rgb(25 5 25 / 0)");
          arm.addColorStop(1, `rgb(25 5 25 / ${side > 0 ? 0.34 : 0.14})`);
          k.fillStyle = arm;
          k.fillRect(side < 0 ? 0 : middle + 19 * px, 0, 20 * px, high);
        }
        const fall = k.createLinearGradient(0, 0, 0, high);
        fall.addColorStop(0, "rgb(255 250 240 / 0.12)");
        fall.addColorStop(0.5, "rgb(255 250 240 / 0)");
        fall.addColorStop(1, "rgb(25 5 25 / 0.16)");
        k.fillStyle = fall;
        k.fillRect(0, 0, cw, ch);
        k.globalCompositeOperation = "source-over";

        begin2d(c, f);
        const [w, h] = [cw / f.dpr, ch / f.dpr];
        const sway = (Math.sin(p * 42) * 0.02 * (1 - finished) + look.x * 0.03) * (0.4 + finished);
        const top = space.y - h / 2 + lerp(space.height * 0.02, space.height * 0.015, finished);
        const left = space.x - w / 2;

        // Where the working stitch is on the stage.
        const now = stitches[Math.min(stitches.length - 1, done)];
        const [nx, ny] = spot(now).map((v) => v / f.dpr);
        const bob = Math.sin(done * 0.9) * cell * 0.35;

        const begin = ease(p, 0.05, 0.16);
        const size0 = Math.min(space.width, space.height) * 0.31;
        const radius = lerp(size0, size0 * 0.52, begin) * Math.sqrt(1 - work * 0.985);
        const bx = lerp(space.x, space.x - space.width * 0.36, begin), by = lerp(space.y, Math.min(f.height - radius - 14, space.y + space.height * 0.46 - radius), begin);

        const shadow = (x: number, y: number, rx: number, ry: number, a: number) => {
          c.save();
          c.translate(x, y);
          c.scale(rx, ry);
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, `rgb(0 0 0 / ${a})`);
          g.addColorStop(1, "rgb(0 0 0 / 0)");
          c.fillStyle = g;
          c.fillRect(-1, -1, 2, 2);
          c.restore();
        };

        const needle = (x: number, y: number, angle: number, long: number, back: number, a: number) => {
          if (a <= 0.01) return;
          const thick = Math.max(3.4, cell * 0.72);
          c.save();
          c.globalAlpha = a;
          c.translate(x, y);
          c.rotate(angle);
          const g = c.createLinearGradient(0, -thick / 2, 0, thick / 2);
          g.addColorStop(0, mix(WOOD, CREAM, 0.5).css);
          g.addColorStop(0.5, WOOD.css);
          g.addColorStop(1, mix(WOOD, hue(80, 40, 20), 0.55).css);
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(long, 0);
          c.lineTo(long - thick * 3, -thick / 2);
          c.lineTo(-back, -thick / 2);
          c.lineTo(-back, thick / 2);
          c.lineTo(long - thick * 3, thick / 2);
          c.fill();
          c.fillStyle = mix(accent, foreground, 0.35).css;
          c.beginPath();
          c.arc(-back, 0, thick * 1.15, 0, TAU);
          c.fill();
          c.restore();
        };

        // At rest the needles are stuck through the ball.
        if (begin < 1) {
          needle(space.x, space.y, -0.95, size0 * 1.75, size0 * 1.5, 1 - begin);
          needle(space.x, space.y, -2.2, size0 * 1.75, size0 * 1.5, 1 - begin);
        }

        if (done > 0) {
          // A hanger comes down for the finished jumper.
          if (finished > 0) {
            c.save();
            c.globalAlpha = finished;
            c.translate(space.x, top + h * 0.07 - (1 - finished) * 40);
            c.rotate(sway * 0.6);
            c.strokeStyle = mix(background, foreground, 0.62).css;
            c.lineWidth = Math.max(2, cell * 0.34);
            c.lineCap = "round";
            c.beginPath();
            c.moveTo(-cell * 13, cell * 4);
            c.lineTo(0, -cell * 0.8);
            c.lineTo(cell * 13, cell * 4);
            c.moveTo(0, -cell * 0.8);
            c.lineTo(0, -cell * 2.6);
            c.arc(cell * 1.5, -cell * 4, cell * 2, Math.PI * 0.82, Math.PI * 2.25);
            c.stroke();
            c.restore();
          }
          c.save();
          c.translate(space.x, top + h * 0.1);
          c.transform(1, 0, sway, 1, 0, 0);
          c.translate(-space.x, -(top + h * 0.1));
          c.shadowColor = "rgb(0 0 0 / 0.24)";
          c.shadowBlur = 22 * f.dpr;
          c.shadowOffsetY = 12 * f.dpr;
          c.drawImage(cloth, left, top, w, h);
          c.restore();
        }

        // Yarn runs from the ball to the needles.
        const running = begin * (1 - ease(p, 0.81, 0.85));
        const y = top + ny - cell * TALL * 0.7;
        if (running > 0.02 && radius > 1) {
          const sx = bx + radius * 0.2, sy = by - radius * 0.86, ex = left + nx, ey = y + bob;
          const slack = Math.sin(done * 0.21) * 16;
          for (const [thick, paint] of [[0.62, mix(accent, hue(24, 10, 20), 0.42).css], [0.46, accent.css], [0.13, alpha(mix(accent, CREAM, 0.5), 0.8)]] as const) {
            c.strokeStyle = paint;
            c.globalAlpha = running;
            c.lineWidth = Math.max(1, cell * thick);
            c.lineCap = "round";
            c.beginPath();
            c.moveTo(sx, sy);
            c.bezierCurveTo(sx - 26 + slack, sy - (sy - ey) * 0.5, ex - 60 + slack, ey - 58, ex, ey);
            c.stroke();
          }
          c.globalAlpha = 1;
        }
        if (radius > 1 && ball) {
          shadow(bx, by + radius * 0.98, radius * 1.15, radius * 0.2, 0.32 * (1 - finished));
          c.save();
          c.translate(bx, by);
          c.globalAlpha = 1 - finished;
          c.save();
          c.rotate(-work * 30);
          c.drawImage(ball, -radius, -radius, radius * 2, radius * 2);
          c.restore();
          // The light stays put while the strands turn.
          c.scale(radius, radius);
          const shade = c.createRadialGradient(-0.35, -0.42, 0.1, 0, 0, 1.05);
          shade.addColorStop(0, "rgb(255 250 235 / 0.22)");
          shade.addColorStop(0.45, "rgb(0 0 0 / 0)");
          shade.addColorStop(1, "rgb(20 5 20 / 0.55)");
          c.fillStyle = shade;
          c.beginPath();
          c.arc(0, 0, 0.985, 0, TAU);
          c.fill();
          c.restore();
        }
        if (running > 0.02) {
          const row = stitches.filter((s) => s.row === now.row);
          const [a, b] = [Math.min(...row.map((s) => s.x)), Math.max(...row.map((s) => s.x))].map((x) => left + ((x + HALF + 1.5) * px) / f.dpr);
          const forward = now.row % 2 === 0;
          const tilt = Math.sin(done * 0.9) * 0.05;
          needle(forward ? a : b, y, forward ? 0.015 : Math.PI - 0.015, b - a + cell * 5, cell * 7, running);
          needle(left + nx, y + bob * 0.4, forward ? Math.PI * 0.8 + tilt : Math.PI * 0.2 - tilt, cell * 4, space.width * 0.24, running);
        }
      },
    };
  };

export function YarnToJumper({ pattern = hearts, chapters, as, screens = 6, className }: YarnToJumperProps) {
  const key = pattern.join("\n");
  const scene = React.useMemo(() => knitting(key.split("\n")), [key]);
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.2, 0.84]}
      screens={screens}
      rest={1}
      scene={scene}
      maxDpr={2}
      label="A ball of yarn unwinds and knits itself, row by row, into a jumper with a pattern across the chest"
      className={className}
    />
  );
}
