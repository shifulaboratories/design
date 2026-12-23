"use client";
/**
 * PrizeSlots: a one-armed bandit that always pays out. Pull the lever, three reels line up and a ticket prints with the offer.
 *
 * Use when: revealing a discount, a giveaway or a random pick in a way people will want to trigger.
 *
 * Usage:
 * ```tsx
 * <PrizeSlots
 *   prizes={[
 *     { symbol: "cherry", label: "10% off", code: "CHERRY10", weight: 3 },
 *     { symbol: "seven", label: "A free month", code: "LUCKY7" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Machine, Spot, ball, blend, box, card, clack, css, ding, drum, extrude, lathe, paint, rect, rounded, sheet,
  type MachineSetup, type MachineView, type Part, type Rgb, type V2, type V3, useSame,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type SlotSymbol = "cherry" | "seven" | "bell" | "star" | "gem" | "clover";
export type Prize = {
  symbol: SlotSymbol;
  /** What they win, short enough for a ticket: "15% off". */
  label: string;
  /** Printed under it, with a copy button. */
  code?: string;
  /** How likely it is against the others. Defaults to 1. */
  weight?: number;
};

export type PrizeSlotsProps = {
  prizes: Prize[];
  /** Lit sign on top. */
  title?: string;
  /** Pulls allowed. Defaults to one. */
  plays?: number;
  /** Choose the prize yourself, such as from a server. Gets the pull's number from 0 and returns a place in `prizes`. */
  pick?: (pull: number) => number;
  sound?: boolean;
  onWin?: (prize: Prize) => void;
  className?: string;
};

type Rig = { spin: (prize: number) => void; lever: (pull: number) => void };

const VIEW: MachineView = { target: [0.12, 2.35, 0], size: [5, 5.6], yaw: -0.3, pitch: 0.16, lens: 25 };
const SYMBOLS: SlotSymbol[] = ["cherry", "bell", "seven", "clover", "gem", "star"];
/** Each reel carries every symbol, in its own order. */
const REELS = [[0, 3, 1, 4, 2, 5], [2, 5, 0, 3, 4, 1], [4, 1, 5, 2, 0, 3]].map((r) => r.map((i) => SYMBOLS[i]));
const STOPS = SYMBOLS.length;

function drawSymbol(ctx: CanvasRenderingContext2D, symbol: SlotSymbol, x: number, y: number, s: number) {
  const fill = (color: string, path: () => void) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    path();
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = ctx.lineJoin = "round";
  if (symbol === "cherry") {
    ctx.strokeStyle = "#3f7d2c";
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    ctx.moveTo(-0.42, 0.35);
    ctx.quadraticCurveTo(-0.3, -0.45, 0.28, -0.8);
    ctx.quadraticCurveTo(0.2, -0.2, 0.42, 0.25);
    ctx.stroke();
    fill("#4f9c37", () => ctx.ellipse(0.52, -0.74, 0.32, 0.14, 0.25, 0, 7));
    for (const [cx, cy] of [[-0.42, 0.42], [0.42, 0.36]]) {
      fill("#c4161c", () => ctx.arc(cx, cy, 0.4, 0, 7));
      fill("rgb(255 255 255 / .55)", () => ctx.ellipse(cx - 0.14, cy - 0.15, 0.11, 0.07, -0.7, 0, 7));
    }
  } else if (symbol === "seven") {
    const seven = () => {
      ctx.moveTo(-0.62, -0.8);
      ctx.lineTo(0.68, -0.8);
      ctx.lineTo(0.68, -0.48);
      ctx.quadraticCurveTo(0.1, 0.1, 0.02, 0.85);
      ctx.lineTo(-0.42, 0.85);
      ctx.quadraticCurveTo(-0.36, 0.1, 0.16, -0.4);
      ctx.lineTo(-0.34, -0.4);
      ctx.lineTo(-0.42, -0.2);
      ctx.lineTo(-0.62, -0.2);
      ctx.closePath();
    };
    ctx.strokeStyle = "#e9b53c";
    ctx.lineWidth = 0.2;
    ctx.beginPath();
    seven();
    ctx.stroke();
    fill("#c4161c", seven);
  } else if (symbol === "bell") {
    fill("#b67a12", () => ctx.arc(0, 0.62, 0.17, 0, 7));
    fill("#e9b53c", () => {
      ctx.moveTo(-0.78, 0.58);
      ctx.quadraticCurveTo(-0.5, 0.3, -0.48, -0.15);
      ctx.bezierCurveTo(-0.44, -0.95, 0.44, -0.95, 0.48, -0.15);
      ctx.quadraticCurveTo(0.5, 0.3, 0.78, 0.58);
    });
    fill("rgb(255 255 255 / .5)", () => ctx.ellipse(-0.2, -0.25, 0.07, 0.26, 0.2, 0, 7));
  } else if (symbol === "star") {
    fill("#2f6fe0", () => {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.4 : 0.92, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.05);
      }
    });
  } else if (symbol === "gem") {
    fill("#1fa6a0", () => [[-0.45, -0.6], [0.45, -0.6], [0.85, -0.1], [0, 0.8], [-0.85, -0.1]].forEach(([a, b]) => ctx.lineTo(a, b)));
    fill("rgb(255 255 255 / .35)", () => [[-0.45, -0.6], [0.45, -0.6], [0.3, -0.1], [-0.3, -0.1]].forEach(([a, b]) => ctx.lineTo(a, b)));
    fill("rgb(0 0 0 / .14)", () => [[0.3, -0.1], [0.85, -0.1], [0, 0.8]].forEach(([a, b]) => ctx.lineTo(a, b)));
  } else {
    ctx.strokeStyle = "#2f7a2a";
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.05, 0.5, 0.3, 0.85);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      fill("#46a03a", () => {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-0.75, -0.35, -0.35, -1.0, 0, -0.6);
        ctx.bezierCurveTo(0.35, -1.0, 0.75, -0.35, 0, 0);
      });
    }
  }
  ctx.restore();
}

const build = (prizes: Prize[], title: string, sound: boolean, rig: React.RefObject<Rig | null>, won: () => void): MachineSetup => (m) => {
  const shell = { color: (c: { accent: V3 }) => c.accent, rough: 0.32, coat: 0.8 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.13 } as const;
  const gold = { color: paint.brass, metal: 1, rough: 0.2 } as const;
  const turned: V3 = [Math.PI / 2, 0, 0];

  // Body: a rounded arch front, on a wider base.
  const arch = (w: number, h: number, r: number): V2[] => rounded([[-w / 2, 0, 0.12], [w / 2, 0, 0.12], [w / 2, h, r], [-w / 2, h, r]], 0.1, { steps: 14 });
  m.add(extrude(arch(3.3, 4.1, 1.1), 1.7, 0.16, [rect(2.5, 1.24, 0.1, 0, 2.35), rect(1.5, 0.3, 0.08, 0, 0.86)], 5), shell, { at: [0, 0.35, 0] });
  m.add(extrude(arch(3.06, 3.86, 1.0), 0.08, 0.03, [arch(2.94, 3.74, 0.95).map(([x, y]): V2 => [x, y + 0.06])]), gold, { at: [0, 0.47, 0.85] });
  m.add(box(3.7, 0.42, 2.1, 0.1), { color: paint.walnut, finish: "wood", rough: 0.4, coat: 0.6 }, { at: [0, 0.21, 0] });
  m.add(box(2.7, 1.5, 0.1), { color: paint.black, rough: 0.9 }, { at: [0, 2.7, -0.7] });
  m.add(box(1.7, 0.5, 0.1), { color: paint.black, rough: 0.9 }, { at: [0, 1.2, 0.2] });

  // Window.
  m.add(extrude(rect(2.76, 1.5, 0.2), 0.16, 0.06, [rect(2.42, 1.16, 0.09)], 5), chrome, { at: [0, 2.7, 0.87] });
  const strip = (reel: SlotSymbol[]) =>
    m.picture(256, 256 * STOPS, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0, "#d9d2c0");
      g.addColorStop(0.12, css(paint.paper));
      g.addColorStop(0.88, css(paint.paper));
      g.addColorStop(1, "#d9d2c0");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256 * STOPS);
      reel.forEach((s, i) => drawSymbol(ctx, s, 128, (i + 0.5) * 256, 86));
      ctx.fillStyle = "rgb(0 0 0 / .1)";
      for (let i = 0; i < STOPS; i++) ctx.fillRect(0, i * 256 - 2, 256, 4);
    });
  // The strip runs round the drum: u is across it, v goes round.
  const reelMesh = sheet((u, v) => {
    const a = v * Math.PI * 2;
    return [(u - 0.5) * 0.74, Math.sin(a) * 0.72, Math.cos(a) * 0.72];
  }, 1, 60);
  const reels = REELS.map((r, i) => m.add(reelMesh, { picture: strip(r), rough: 0.5, coat: 0.3 }, { at: [(i - 1) * 0.8, 2.7, 0.1] }));
  m.add(box(2.4, 0.022, 0.02, 0.005), { color: paint.red, glow: 0.5 }, { at: [0, 2.7, 0.86] });
  m.add(card(rect(2.5, 1.2)), { color: [0.9, 0.95, 1], opacity: 0.05, rough: 0.05, coat: 1 }, { at: [0, 2.7, 0.88] });

  // Sign, bulbs, coin slot and tray.
  const sign = m.picture(1024, 300, (ctx, c) => {
    const back = blend(c.accent, [1, 0.96, 0.86], 0.88);
    ctx.fillStyle = css(back);
    ctx.fillRect(0, 0, 1024, 300);
    let size = 190;
    do ctx.font = `700 ${(size -= 4)}px ${m.fonts.display}`;
    while (ctx.measureText(title).width > 900);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(blend(c.accent, [0, 0, 0], 0.25));
    ctx.fillText(title, 512, 160);
  });
  const lit = m.add(card(rect(2.1, 0.62, 0.12)), { picture: sign, glow: 0.35, rough: 0.4, coat: 0.6 }, { at: [0, 3.86, 0.862] });
  m.add(extrude(rect(2.24, 0.76, 0.18), 0.1, 0.03, [rect(2.08, 0.6, 0.11)]), gold, { at: [0, 3.86, 0.86] });
  const bulbs: Part[] = [];
  const bulb = ball(0.062);
  for (let i = 0; i < 17; i++) {
    // Along the arch, from one foot of the curve to the other.
    const t = i / 16, a = Math.PI * (1 - t), x = Math.cos(a), y = Math.sin(a);
    const k = Math.min(1.36 / Math.abs(x || 1e-6), 1.0 / (y || 1e-6)), round = 1 / Math.hypot(x / 1.36, y / 1.0);
    const r = k * 0.3 + round * 0.7;
    bulbs.push(m.add(bulb, { color: paint.amber, glow: 0.9, coat: 1, rough: 0.2 }, { at: [x * r, 3.36 + y * r * 0.98, 0.88] }));
  }
  m.add(extrude(rect(1.66, 0.46, 0.12), 0.12, 0.04, [rect(1.46, 0.26, 0.07)]), chrome, { at: [0, 1.21, 0.87] });

  // The ticket comes out of the tray towards the viewer.
  let prize = 0;
  const ticket = m.picture(700, 420, (ctx, c) => {
    ctx.fillStyle = css(paint.paper);
    ctx.fillRect(0, 0, 700, 420);
    ctx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 12; i++) for (const y of [0, 420]) {
      ctx.beginPath();
      ctx.arc((i + 0.5) * (700 / 12), y, 13, 0, 7);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = css(c.accent);
    ctx.fillRect(28, 40, 644, 10);
    ctx.fillRect(28, 370, 644, 10);
    ctx.fillStyle = css(paint.ink);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const p = prizes[prize];
    let size = 130;
    do ctx.font = `700 ${(size -= 4)}px ${m.fonts.display}`;
    while (ctx.measureText(p.label).width > 600);
    ctx.fillText(p.label, 350, p.code ? 175 : 215);
    if (p.code) {
      ctx.font = `600 52px ${m.fonts.mono}`;
      ctx.fillText(p.code, 350, 300);
    }
  });
  const paper = m.add(sheet((u, v) => [(u - 0.5) * 1.34, -(1 - v) * 0.74, Math.sin((1 - v) * 1.4) * 0.36], 2, 16), { picture: ticket, rough: 0.8 }, { at: [0, 1.28, 0.5] });
  paper.hidden = true;

  // Lever.
  m.add(drum(0.3, 0.24, 0.06), chrome, { at: [1.72, 1.9, 0.1], turn: [0, 0, Math.PI / 2] });
  m.add(drum(0.2, 0.3, 0.06), gold, { at: [1.84, 1.9, 0.1], turn: [0, 0, Math.PI / 2] });
  const arm = m.joint([1.92, 1.9, 0.1]);
  m.add(lathe([[0, 0], [0.075, 0], [0.045, 1.7], [0, 1.7]]), chrome, { on: arm });
  m.add(drum(0.09, 0.08, 0.02), gold, { on: arm, at: [0, 1.66, 0] });
  m.add(ball(0.22), { color: paint.red, rough: 0.2, coat: 1, spot: "lever" }, { on: arm, at: [0, 1.86, 0] });
  m.spot("lever", arm, [0.5, 0.9, 0.5], [0, 1.6, 0]);
  for (const [x, y] of [[-1.2, 1.62], [1.2, 1.62]]) m.add(drum(0.05, 0.04, 0.015), chrome, { at: [x, y, 0.86], turn: turned });

  // v = 0 faces the viewer, so symbol i sits (i + 0.5) stops from the top of the strip.
  const angleFor = (reel: number, symbol: SlotSymbol) => ((STOPS - REELS[reel].indexOf(symbol) - 0.5) / STOPS) * Math.PI * 2;
  const spin = reels.map((_, i) => ({ at: angleFor(i, SYMBOLS[(i * 2 + 2) % 6]), speed: 0, left: 0, from: 0, to: 0, t: 1 }));
  let pull = 0, held = false, time = 0, flash = 0, out = 0, printing = false, rolling = false;
  rig.current = {
    lever(to) {
      held = to > 0;
      pull = to;
      m.wake();
    },
    spin(index) {
      held = false;
      prize = index;
      rolling = true;
      printing = false;
      paper.hidden = true;
      out = 0;
      ticket.draw();
      if (pull < 0.5) pull = 1;
      if (sound) clack(420, 0.12, 0.5);
      spin.forEach((s, i) => {
        s.from = s.at % (Math.PI * 2);
        s.to = angleFor(i, prizes[index].symbol) + Math.PI * 2 * (5 + i * 2);
        s.t = m.still ? 1 : 0;
      });
      m.wake();
    },
  };
  return (dt) => {
    time += dt;
    if (!held) pull = m.ease(pull, 0, 6, dt);
    arm.turn[0] = 0.12 + pull * 1.15;
    let moving = false;
    spin.forEach((s, i) => {
      const long = 1.5 + i * 0.55;
      const was = s.t;
      s.t = Math.min(1, s.t + dt / long);
      if (rolling) {
        // Fast, then slowing, with a small bounce as the brake catches.
        const e = 1 - (1 - s.t) ** 3, bounce = s.t > 0.86 ? Math.sin((s.t - 0.86) / 0.14 * Math.PI) * 0.07 : 0;
        s.at = s.from + (s.to - s.from) * e + bounce;
        if (was < 0.9 && s.t >= 0.9 && sound) clack(600, 0.07, 0.4);
      }
      if (s.t < 1) moving = true;
      reels[i].turn[0] = s.at;
    });
    if (rolling && !moving) {
      rolling = false;
      printing = true;
      flash = 2.6;
      paper.hidden = false;
      if (sound) for (const [i, p] of [1320, 1660, 1980, 2640].entries()) setTimeout(() => ding(p, 0.8), i * 110);
      won();
    }
    if (printing) out = m.still ? 1 : clamp(out + dt * 0.9);
    paper.at = [0, 1.28, 0.5 + 0.42 * out];
    paper.scale = 1;
    paper.turn[0] = (1 - out) * -1.2;
    flash = Math.max(0, flash - dt);
    bulbs.forEach((b, i) => {
      const chase = rolling ? (Math.floor(time * 14) + i) % 3 === 0 : flash > 0 ? Math.floor(time * 7) % 2 === i % 2 : true;
      b.look.glow = chase ? 0.95 : 0.12;
    });
    lit.look.glow = flash > 0 ? 0.35 + 0.35 * Math.abs(Math.sin(time * 11)) : 0.35;
    m.lamps[0] = { at: [0, 2.8, 0.9], color: [1, 0.93, 0.8], power: 0.5 };
    m.lamps[1] = { at: [0, 4.3, 1.5], color: paint.amber as Rgb, power: 0.25 + (flash > 0 ? 0.5 : 0) };
    return rolling || held || pull > 0 || flash > 0 || (printing && out < 1);
  };
};

export function PrizeSlots({ prizes, title = "Lucky pull", plays = 1, pick, sound = false, onWin, className }: PrizeSlotsProps) {
  const [won, setWon] = React.useState<number | null>(null);
  const [pulls, setPulls] = React.useState(0);
  const [spinning, setSpinning] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const rig = React.useRef<Rig | null>(null);
  const next = React.useRef(0);
  const arrived = React.useRef(() => {});
  const list = useSame(prizes);
  const setup = React.useCallback<MachineSetup>((m) => build(list, title, sound, rig, () => arrived.current())(m), [list, title, sound]);
  React.useEffect(() => {
    arrived.current = () => {
      setSpinning(false);
      setWon(next.current);
      onWin?.(prizes[next.current]);
    };
  });
  const over = pulls >= plays;

  const spin = () => {
    if (spinning || over) return rig.current?.lever(0);
    const total = prizes.reduce((s, p) => s + (p.weight ?? 1), 0);
    let roll = Math.random() * total;
    next.current = pick?.(pulls) ?? prizes.findIndex((p) => (roll -= p.weight ?? 1) < 0);
    if (next.current < 0) next.current = 0;
    setPulls(pulls + 1);
    setSpinning(true);
    setWon(null);
    setCopied(false);
    rig.current?.spin(next.current);
  };
  const drag = React.useRef<{ y: number; far: number } | null>(null);
  const prize = won === null ? null : prizes[won];
  const left = plays - pulls;

  return (
    <div className={cn("mx-auto flex w-full max-w-lg flex-col items-center gap-3", className)}>
      <Machine label={title} setup={setup} view={VIEW} className="aspect-[50/56] w-full">
        <Spot
          name="lever"
          label="Pull the lever"
          aria-disabled={spinning || over}
          className="cursor-grab touch-none rounded-full active:cursor-grabbing"
          onPointerDown={(e) => {
            if (spinning || over) return;
            drag.current = { y: e.clientY, far: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            d.far = clamp((e.clientY - d.y) / 130);
            rig.current?.lever(d.far);
          }}
          onPointerCancel={() => {
            drag.current = null;
            rig.current?.lever(0);
          }}
          onClick={() => {
            const far = drag.current?.far ?? 0;
            drag.current = null;
            // A tap pulls it. A drag has to go most of the way down.
            if (far > 0.05 && far < 0.6) rig.current?.lever(0);
            else spin();
          }}
        />
      </Machine>
      <div aria-live="polite" className="flex min-h-22 flex-col items-center gap-2 text-center">
        {prize ? (
          <>
            <p className="text-lg font-medium text-foreground">You won: {prize.label}</p>
            {prize.code && (
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(prize.code!).then(() => setCopied(true), () => {})}
                className="min-h-10 cursor-pointer rounded-control border border-border bg-surface px-4 font-mono text-sm text-foreground hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {prize.code} <span className="font-sans text-muted">{copied ? "Copied" : "Copy"}</span>
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">{spinning ? "Spinning" : "Pull the lever. Every pull wins."}</p>
        )}
        {prize && left > 0 && <p className="text-sm text-muted">{left === 1 ? "1 pull left" : `${left} pulls left`}</p>}
      </div>
    </div>
  );
}
