"use client";

/**
 * MatchCut: one circle rolls through the story and is something else after every turn. An orange, a record, a wheel, a clock, the moon.
 *
 * Use when: one idea, day or brand has to link several subjects, such as a studio's services, a city guide or a day in the life.
 *
 * Usage:
 * ```tsx
 * <MatchCut
 *   acts={[
 *     { shape: "orange", title: "Breakfast" },
 *     { shape: "record", title: "A slow first hour" },
 *     { shape: "wheel", title: "The long way to work" },
 *     { shape: "moon", title: "Good night" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { begin2d, type SceneSetup } from "@/lib/scene";
import { changes, ease, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type MatchCutShape = "orange" | "record" | "wheel" | "clock" | "moon" | "ball" | "button" | "globe";

export type MatchCutProps = {
  /** What the circle is, with the words beside it. Three to seven work well. */
  acts: (Chapter & { shape: MatchCutShape })[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const INK = "#1c1a22";

/** Every shape has a backdrop, the colour of the words on it, and a drawing. The circle has radius 1. `turn` is how far it has rolled. */
type Look = { back: string; ground: string; ink: "dark" | "light"; draw: (c: Ctx, turn: number) => void };

const disc = (c: Ctx, r: number, fill: string | CanvasGradient, x = 0, y = 0) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
};
const ring = (c: Ctx, r: number, wide: number, stroke: string) => {
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.lineWidth = wide;
  c.strokeStyle = stroke;
  c.stroke();
};
const petal = (c: Ctx, from: number, to: number, r0: number, r1: number, soft: number) => {
  const mid = (from + to) / 2;
  c.beginPath();
  c.moveTo(Math.cos(mid) * r0, Math.sin(mid) * r0);
  c.arc(0, 0, r1, from + soft, to - soft);
  c.closePath();
};
/** Paints something in the ring's own turn, then puts the canvas back. */
const turned = (c: Ctx, a: number, paint: () => void) => {
  c.save();
  c.rotate(a);
  paint();
  c.restore();
};

/** Everything a lamp at the top left doesn't reach. Clip to the circle first. */
const shadow = (c: Ctx, fill: string) => {
  c.beginPath();
  c.rect(-1.1, -1.1, 2.2, 2.2);
  c.arc(-0.34, -0.22, 1.02, 0, TAU);
  c.fillStyle = fill;
  c.fill("evenodd");
};

const looks: Record<MatchCutShape, Look> = {
  orange: {
    back: "#ffd9a8",
    ground: "#f7bd7a",
    ink: "dark",
    draw: (c, turn) =>
      turned(c, turn, () => {
        disc(c, 1, "#f47a1f");
        disc(c, 0.92, "#ffe9c9");
        c.lineJoin = "round";
        for (let i = 0; i < 10; i++) {
          petal(c, (i / 10) * TAU, ((i + 1) / 10) * TAU, 0.14, 0.8, 0.075);
          c.fillStyle = c.strokeStyle = i % 2 ? "#ff9a2e" : "#ff8f1f";
          c.lineWidth = 0.05;
          c.fill();
          c.stroke();
          // Juice cells.
          c.strokeStyle = "#ffc070";
          c.lineWidth = 0.022;
          c.lineCap = "round";
          for (const [k, r] of [[0.32, 0.55], [0.5, 0.42], [0.68, 0.6], [0.5, 0.68]]) {
            const a = ((i + k) / 10) * TAU;
            c.beginPath();
            c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            c.lineTo(Math.cos(a) * (r + 0.1), Math.sin(a) * (r + 0.1));
            c.stroke();
          }
        }
        disc(c, 0.055, "#ffe9c9");
      }),
  },
  record: {
    back: "#c4321e",
    ground: "#a32614",
    ink: "light",
    draw: (c, turn) => {
      disc(c, 1, "#17151b");
      for (let r = 0.44; r < 0.97; r += 0.036) ring(c, r, 0.007, r > 0.68 && r < 0.71 ? "#0b0a0d" : "#322e3a");
      ring(c, 0.7, 0.03, "#0f0e12");
      // The shine stays put while the record turns under it.
      for (const a of [-0.85, Math.PI - 0.85]) {
        const shine = c.createConicGradient(a - 0.42, 0, 0);
        shine.addColorStop(0, "rgb(255 255 255 / 0)");
        shine.addColorStop(0.067, "rgb(255 255 255 / 0.24)");
        shine.addColorStop(0.134, "rgb(255 255 255 / 0)");
        disc(c, 0.97, shine);
      }
      turned(c, turn, () => {
        disc(c, 0.36, "#ffc83d");
        c.save();
        c.beginPath();
        c.arc(0, 0, 0.36, 0, TAU);
        c.clip();
        c.fillStyle = "#c4321e";
        c.fillRect(-0.4, 0.06, 0.8, 0.07);
        c.fillRect(-0.4, 0.17, 0.8, 0.05);
        c.fillRect(-0.4, 0.26, 0.8, 0.03);
        c.restore();
        disc(c, 0.09, "#17151b", 0, -0.18);
        disc(c, 0.028, "#c4321e");
      });
    },
  },
  wheel: {
    back: "#bfe3dc",
    ground: "#8fc9be",
    ink: "dark",
    draw: (c, turn) => {
      ring(c, 0.94, 0.12, "#26232d");
      ring(c, 0.955, 0.025, "#4a4555");
      ring(c, 0.83, 0.055, "#f4f1ea");
      turned(c, turn, () => {
        c.strokeStyle = "#57606b";
        c.lineWidth = 0.013;
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * TAU, lean = i % 2 ? 1.25 : -1.25;
          c.beginPath();
          c.moveTo(Math.cos(a) * 0.8, Math.sin(a) * 0.8);
          c.lineTo(Math.cos(a + lean) * 0.1, Math.sin(a + lean) * 0.1);
          c.stroke();
        }
        c.fillStyle = "#ff7a3d";
        c.beginPath();
        c.arc(0, 0, 0.72, -0.2, 0.2);
        c.arc(0, 0, 0.54, 0.16, -0.16, true);
        c.fill();
        c.fillStyle = "#26232d";
        c.fillRect(-0.02, -0.82, 0.04, 0.12);
      });
      disc(c, 0.13, "#26232d");
      disc(c, 0.07, "#f4f1ea");
    },
  },
  clock: {
    back: "#2f4b9a",
    ground: "#243b7e",
    ink: "light",
    draw: (c, turn) => {
      disc(c, 1, "#ffc83d");
      disc(c, 0.88, "#fffaf0");
      c.lineCap = "round";
      for (let i = 0; i < 60; i++)
        turned(c, (i / 60) * TAU, () => {
          c.strokeStyle = i % 5 ? "#c9c2b4" : INK;
          c.lineWidth = i % 5 ? 0.012 : 0.034;
          c.beginPath();
          c.moveTo(0, -0.8);
          c.lineTo(0, i % 5 ? -0.77 : i % 15 ? -0.7 : -0.64);
          c.stroke();
        });
      const hand = (a: number, long: number, wide: number, color: string, tail = 0) =>
        turned(c, a, () => {
          c.strokeStyle = color;
          c.lineWidth = wide;
          c.beginPath();
          c.moveTo(0, tail);
          c.lineTo(0, -long);
          c.stroke();
        });
      // Scrolling runs the day along.
      hand((turn * 3) / 12, 0.4, 0.07, INK);
      hand(turn * 3, 0.62, 0.05, INK);
      hand(turn * 9, 0.7, 0.018, "#e4452f", 0.16);
      disc(c, 0.055, "#e4452f");
    },
  },
  moon: {
    back: "#14162e",
    ground: "#0d0f22",
    ink: "light",
    draw: (c, turn) => {
      disc(c, 1, "#f3ead2");
      c.save();
      c.beginPath();
      c.arc(0, 0, 1, 0, TAU);
      c.clip();
      turned(c, turn, () => {
        for (const [x, y, r] of [[-0.35, -0.3, 0.24], [0.3, 0.16, 0.3], [-0.2, 0.46, 0.16], [0.42, -0.5, 0.15], [-0.68, 0.18, 0.13], [0.06, -0.72, 0.09], [0.02, -0.02, 0.07], [0.7, 0.5, 0.1], [0.12, 0.76, 0.12]]) {
          disc(c, r, "#e0d3b2", x, y);
          c.save();
          c.beginPath();
          c.arc(x, y, r, 0, TAU);
          c.clip();
          disc(c, r, "#cfc09a", x - r * 0.18, y - r * 0.2);
          disc(c, r * 0.97, "#e0d3b2", x + r * 0.05, y + r * 0.06);
          c.restore();
        }
      });
      // The dark side.
      shadow(c, "rgb(20 22 46 / 0.32)");
      c.restore();
    },
  },
  ball: {
    back: "#8fd08a",
    ground: "#67b562",
    ink: "dark",
    draw: (c, turn) => {
      disc(c, 1, "#fffdf6");
      c.save();
      c.beginPath();
      c.arc(0, 0, 1, 0, TAU);
      c.clip();
      turned(c, turn, () => {
        const five = (x: number, y: number, r: number, a: number) => {
          c.beginPath();
          for (let i = 0; i < 5; i++) c.lineTo(x + Math.cos(a + (i / 5) * TAU) * r, y + Math.sin(a + (i / 5) * TAU) * r);
          c.closePath();
          c.fill();
        };
        c.fillStyle = c.strokeStyle = INK;
        c.lineWidth = 0.035;
        five(0, 0, 0.32, -Math.PI / 2);
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i / 5) * TAU;
          five(Math.cos(a + TAU / 10) * 1.02, Math.sin(a + TAU / 10) * 1.02, 0.32, a + TAU / 10);
          c.beginPath();
          c.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3);
          c.lineTo(Math.cos(a) * 0.66, Math.sin(a) * 0.66);
          c.lineTo(Math.cos(a + 0.35) * 0.84, Math.sin(a + 0.35) * 0.84);
          c.moveTo(Math.cos(a) * 0.66, Math.sin(a) * 0.66);
          c.lineTo(Math.cos(a - 0.35) * 0.84, Math.sin(a - 0.35) * 0.84);
          c.stroke();
        }
      });
      c.restore();
    },
  },
  button: {
    back: "#f5b6c8",
    ground: "#ea92ab",
    ink: "dark",
    draw: (c, turn) =>
      turned(c, turn, () => {
        disc(c, 1, "#2f6d8a");
        disc(c, 0.94, "#3f87a8");
        disc(c, 0.76, "#2f6d8a");
        disc(c, 0.73, "#3a7e9d");
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) disc(c, 0.115, "#f5b6c8", x * 0.2, y * 0.2);
        c.strokeStyle = "#fff3dc";
        c.lineWidth = 0.08;
        c.lineCap = "round";
        for (const s of [1, -1]) {
          c.beginPath();
          c.moveTo(-0.2 * s, -0.2);
          c.lineTo(0.2 * s, 0.2);
          c.stroke();
        }
      }),
  },
  globe: {
    back: "#f6e7c6",
    ground: "#e3cd9d",
    ink: "dark",
    draw: (c, turn) => {
      disc(c, 1, "#4aa3d1");
      c.save();
      c.beginPath();
      c.arc(0, 0, 1, 0, TAU);
      c.clip();
      // Land slides past, so the globe spins instead of rolling.
      const far = ((turn / TAU) * 4) % 4;
      c.fillStyle = "#6cbf6a";
      for (const at of [-4, 0, 4])
        for (const [x, y, w, h] of [[-1.3, -0.35, 0.5, 0.4], [-1, 0.42, 0.26, 0.42], [0.2, -0.42, 0.62, 0.34], [0.28, 0.24, 0.32, 0.46], [1.5, 0.45, 0.28, 0.2]]) {
          c.beginPath();
          c.ellipse(x - far + at + 1, y, w, h, 0.35, 0, TAU);
          c.fill();
        }
      shadow(c, "rgb(20 40 80 / 0.18)");
      c.restore();
    },
  },
};

const reel =
  (shapes: MatchCutShape[]) =>
  (story: StoryState): SceneSetup =>
  (canvas) => {
    const c = canvas.getContext("2d");
    if (!c) return null;
    const changed = changes();
    const last = shapes.length - 1;
    return {
      draw(f) {
        if (!changed(f, story)) return;
        const p = clamp(story.current);
        const space = room(f, story);
        const act = Math.min(last, Math.floor(p * shapes.length));
        const local = p * shapes.length - act;
        // Most of an act the circle turns on the spot; at the end of it, it rolls into the next.
        const cut = act < last ? ease(local, 0.66, 1) : 0;
        const r = Math.min(space.width * 0.36, space.height * 0.37);
        const floor = space.y + r;
        begin2d(c, f);

        // One wipe per cut: the next world follows the circle's edge across the stage.
        const paint = (shape: MatchCutShape) => {
          const { back, ground } = looks[shape];
          c.fillStyle = back;
          c.fillRect(0, 0, f.width, f.height);
          c.fillStyle = ground;
          c.fillRect(0, floor, f.width, f.height);
        };
        // Distance rolled equals angle turned: a circle that slips looks wrong at once.
        const reach = f.width - space.x + r * 1.3;
        const hop = Math.sin(cut * Math.PI) * r * 0.18;
        const x = space.x;
        const turn = local * 1.5 + (act + cut * 0.9) * 2.2 + ease(local, 0.5, 1) * 2;
        paint(shapes[act]);

        const wheel = (shape: MatchCutShape, clip?: () => void) => {
          c.save();
          clip?.();
          c.fillStyle = "rgb(0 0 0 / 0.16)";
          c.beginPath();
          c.ellipse(x + r * 0.1, floor + 1, r * (0.86 - (hop / r) * 0.8), r * 0.06, 0, 0, TAU);
          c.fill();
          c.translate(x, space.y - hop);
          c.scale(r, r);
          looks[shape].draw(c, turn);
          c.restore();
        };
        if (cut <= 0) return wheel(shapes[act]);

        // The blade turns with the circle, from its middle to the far corners.
        const long = Math.hypot(f.width, f.height) + reach;
        const from = -Math.PI / 2, sweep = cut * TAU;
        const blade = () => {
          c.beginPath();
          c.moveTo(x, space.y - hop);
          c.arc(x, space.y - hop, long, from, from + sweep);
          c.closePath();
          c.clip();
        };
        wheel(shapes[act]);
        c.save();
        blade();
        paint(shapes[act + 1]);
        c.restore();
        wheel(shapes[act + 1], blade);
      },
    };
  };

export function MatchCut({ acts, as, screens = 1 + acts.length, className }: MatchCutProps) {
  const key = acts.map(({ shape }) => shape).join();
  const scene = React.useMemo(() => reel(key.split(",") as MatchCutShape[]), [key]);
  const tones = acts.map(({ shape }) => looks[shape].ink);
  return (
    <Story
      chapters={acts}
      as={as}
      marks={acts.map((_, i) => (i ? (i - 0.17) / acts.length : 0))}
      screens={screens}
      rest={lerp(0, 1, 0.5 / acts.length)}
      scene={scene}
      maxDpr={2}
      tones={tones}
      label={`One circle turns into ${acts.map(({ shape }) => `${/^[aeiou]/.test(shape) ? "an" : "a"} ${shape}`).join(", then ")}`}
      className={className}
    />
  );
}
