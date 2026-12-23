"use client";
/**
 * ArcadeCabinet: a full-size cabinet with a playable shooter whose invaders are the letters of your message, on a glowing tube screen.
 *
 * Use when: a 404, waiting or launch page should give people something to play, with your own word as the target.
 *
 * Usage:
 * ```tsx
 * <ArcadeCabinet title="Lost" message="PAGE NOT FOUND" onGameOver={(score) => save(score)} />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Machine, Spot, ball, blend, box, card, clack, css, drum, extrude, paint, rect, rounded, sound as audioContext, tube, tubeFace,
  type MachineSetup, type MachineView, type Rgb, type V2, type V3,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type ArcadeCabinetProps = {
  /** The lit sign on top. */
  title?: string;
  /** The words to shoot down, one line of invaders per word. Short words work best. */
  message?: string;
  lives?: number;
  /** Bleeps and explosions. */
  sound?: boolean;
  onScore?: (score: number) => void;
  onGameOver?: (score: number, won: boolean) => void;
  className?: string;
};

type Rig = { start: () => void; steer: (by: number) => void; fire: (on: boolean) => void };

const VIEW: MachineView = { target: [0, 2.78, 0], size: [4.5, 6.6], yaw: -0.42, pitch: 0.12, lens: 25 };
const W = 256, H = 196;

type Enemy = { cells: Set<number>; full: number; w: number; h: number; x: number; y: number; hue: number };
type Shot = { x: number; y: number; dead?: boolean };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };

/** Turns text into blocks by drawing it tiny and seeing which pixels fill in. */
function blockLetters(message: string, font: string): Enemy[] {
  const pen = Object.assign(document.createElement("canvas"), { width: 24, height: 24 }).getContext("2d", { willReadFrequently: true })!;
  const words = message.toUpperCase().split(/\s+/).filter(Boolean).slice(0, 4);
  return words.flatMap((word, row) => {
    const letters = [...word].slice(0, 12).map((char) => {
      pen.clearRect(0, 0, 24, 24);
      pen.font = `800 14px ${font}`;
      pen.textBaseline = "alphabetic";
      pen.fillText(char, 3, 18);
      const { data } = pen.getImageData(0, 0, 24, 24), on: [number, number][] = [];
      for (let i = 0; i < 576; i++) if (data[i * 4 + 3] > 125) on.push([i % 24, Math.floor(i / 24)]);
      const left = Math.min(...on.map((p) => p[0])), top = Math.min(...on.map((p) => p[1]));
      return { cells: new Set(on.map(([x, y]) => (y - top) * 24 + x - left)), full: on.length, w: Math.max(...on.map((p) => p[0])) - left + 1, h: Math.max(...on.map((p) => p[1])) - top + 1 };
    }).filter((l) => l.full);
    const gap = 5, wide = letters.reduce((s, l) => s + l.w + gap, -gap);
    let x = (W - wide) / 2;
    return letters.map((l) => {
      const e = { ...l, x, y: 34 + row * 18, hue: row };
      x += l.w + gap;
      return e;
    });
  });
}

type Game = ReturnType<typeof createGame>;
function createGame(message: string, lives: number, font: string, beep: (kind: "shot" | "hit" | "boom" | "hurt" | "win") => void) {
  const g = {
    mode: "attract" as "attract" | "play" | "over", won: false, score: 0, lives, wave: 1,
    ship: W / 2, tilt: 0, steer: 0, firing: false, tapped: false, heat: 0, safe: 0, shake: 0, flash: 0,
    way: 1, enemies: blockLetters(message, font), shots: [] as Shot[], bombs: [] as Shot[], sparks: [] as Spark[], bombIn: 1.4,
    start() {
      Object.assign(g, { mode: "play", won: false, score: 0, lives, wave: 1, ship: W / 2, way: 1, tapped: false, heat: 0, safe: 1, shots: [], bombs: [], sparks: [], enemies: blockLetters(message, font), bombIn: 1.6 });
      // The message starts at the left, so its first pass goes right over the ship.
      const left = Math.min(...g.enemies.map((e) => e.x)) - 26;
      for (const e of g.enemies) e.x -= Math.max(0, left);
    },
    burst(x: number, y: number, count: number, hue: number) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * 6.28, s = 15 + Math.random() * 70;
        g.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.5, hue });
      }
    },
    end(won: boolean) {
      g.mode = "over";
      g.won = won;
      g.firing = false;
    },
    step(dt: number) {
      g.shake = Math.max(0, g.shake - dt * 3);
      g.flash = Math.max(0, g.flash - dt * 4);
      g.sparks = g.sparks.filter((s) => {
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 60 * dt;
        return s.life > 0;
      });
      if (g.mode !== "play") return;
      g.tilt += (g.steer - g.tilt) * Math.min(1, dt * 14);
      g.ship = clamp(g.ship + g.tilt * 128 * dt, 10, W - 10);
      g.safe -= dt;
      g.heat -= dt;
      if ((g.firing || g.tapped) && g.heat <= 0) {
        g.tapped = false;
        g.heat = 0.2;
        g.shots.push({ x: g.ship, y: H - 24 });
        beep("shot");
      }
      // The whole message slides from side to side and drops at each edge, faster as it thins out.
      const left = Math.min(...g.enemies.map((e) => e.x)), right = Math.max(...g.enemies.map((e) => e.x + e.w));
      const pace = (9 + g.wave * 4) * (1 + 14 / (g.enemies.length + 5));
      const move = g.way * pace * dt;
      if ((g.way > 0 && right + move > W - 6) || (g.way < 0 && left + move < 6)) {
        g.way *= -1;
        for (const e of g.enemies) e.y += 5;
      } else for (const e of g.enemies) e.x += move;

      for (const s of g.shots) {
        const from = s.y;
        s.y -= 210 * dt;
        for (const e of g.enemies) {
          if (s.dead || s.x < e.x || s.x >= e.x + e.w) continue;
          for (let y = from; y > s.y && !s.dead; y--) {
            const cx = Math.floor(s.x - e.x), cy = Math.floor(y - e.y);
            if (cy < 0 || cy >= e.h || !e.cells.has(cy * 24 + cx)) continue;
            // Blow a chunk out of the letter.
            s.dead = true;
            for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4) e.cells.delete((cy + j) * 24 + cx + i);
            g.burst(s.x, y, 6, e.hue);
            if (e.cells.size < e.full * 0.45) {
              e.cells.clear();
              g.score += 100;
              g.shake = 0.5;
              g.burst(e.x + e.w / 2, e.y + e.h / 2, 26, e.hue);
              beep("boom");
            } else {
              g.score += 10;
              beep("hit");
            }
          }
        }
      }
      g.enemies = g.enemies.filter((e) => e.cells.size);
      g.bombIn -= dt;
      if (g.bombIn < 0 && g.enemies.length) {
        const e = g.enemies[Math.floor(Math.random() * g.enemies.length)];
        g.bombs.push({ x: e.x + e.w / 2, y: e.y + e.h });
        g.bombIn = (0.7 + Math.random() * 1.1) / (1 + g.wave * 0.12);
      }
      for (const b of g.bombs) {
        b.y += 74 * dt;
        if (g.safe < 0 && Math.abs(b.x - g.ship) < 8 && b.y > H - 26 && b.y < H - 12) {
          b.dead = true;
          g.lives--;
          g.safe = 1.6;
          g.shake = 1;
          g.flash = 1;
          g.burst(g.ship, H - 18, 36, 9);
          beep("hurt");
        }
      }
      g.shots = g.shots.filter((s) => !s.dead && s.y > 0);
      g.bombs = g.bombs.filter((b) => !b.dead && b.y < H);
      if (!g.enemies.length) {
        beep("win");
        g.end(true);
      } else if (g.lives <= 0 || g.enemies.some((e) => e.y + e.h > H - 28)) g.end(false);
    },
  };
  return g;
}

function drawGame(ctx: CanvasRenderingContext2D, g: Game, hues: Rgb[], font: string, title: string, time: number) {
  const s = 3;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.fillStyle = "#05060d";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const depth = 1 + (i % 3);
    ctx.fillStyle = `rgb(255 255 255 / ${0.16 * depth})`;
    ctx.fillRect((i * 97.3) % W, (i * 53.7 + time * depth * 9) % H, 1, 1);
  }
  const jolt = g.shake * 3;
  ctx.translate(Math.sin(time * 71) * jolt, Math.cos(time * 63) * jolt);
  const write = (text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") => {
    ctx.font = `700 ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };
  for (const e of g.enemies) {
    ctx.fillStyle = css(hues[e.hue % hues.length]);
    const bob = g.mode === "attract" ? Math.sin(time * 2.4 + e.x * 0.06) * 2 : 0;
    for (const c of e.cells) ctx.fillRect(Math.round(e.x) + (c % 24), Math.round(e.y + bob) + Math.floor(c / 24), 1.06, 1.06);
  }
  ctx.fillStyle = css(hues[1]);
  for (const p of g.shots) ctx.fillRect(p.x - 0.75, p.y, 1.5, 6);
  ctx.fillStyle = "#ff6a6a";
  for (const b of g.bombs) {
    ctx.fillRect(b.x - 1, b.y, 2, 2);
    ctx.fillRect(b.x - 1 + Math.sin(b.y) * 1.5, b.y - 3, 2, 2);
  }
  for (const p of g.sparks) {
    ctx.globalAlpha = clamp(p.life * 2.4);
    ctx.fillStyle = p.hue === 9 ? "#fff" : css(hues[p.hue % hues.length]);
    ctx.fillRect(p.x, p.y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  if (g.mode !== "over" && (g.safe < 0 || g.mode === "attract" || Math.floor(time * 12) % 2)) {
    const x = Math.round(g.ship), y = H - 24;
    ctx.fillStyle = "#f4f6ff";
    ctx.fillRect(x - 1, y, 2, 3);
    ctx.fillRect(x - 3, y + 3, 6, 4);
    ctx.fillRect(x - 8, y + 7, 16, 4);
    ctx.fillStyle = css(hues[0]);
    ctx.fillRect(x - 8, y + 11, 4, 2);
    ctx.fillRect(x + 4, y + 11, 4, 2);
  }
  const pale = "#dfe4ff";
  write(String(g.score).padStart(5, "0"), 14, 27, 12, pale, "left");
  for (let i = 0; i < g.lives; i++) {
    ctx.fillStyle = css(hues[0]);
    ctx.fillRect(W - 24 - i * 13, 20, 9, 4);
    ctx.fillRect(W - 21 - i * 13, 17, 3, 3);
  }
  if (g.mode === "attract") {
    write(title.toUpperCase(), W / 2, 122, 15, pale);
    if (time % 1.2 < 0.8) write("PRESS START", W / 2, 146, 12, css(hues[1]));
  } else if (g.mode === "over") {
    write(g.won ? "ALL CLEAR" : "GAME OVER", W / 2, 104, 24, g.won ? css(hues[1]) : "#ff6a6a");
    write(`SCORE ${g.score}`, W / 2, 126, 12, pale);
    if (time % 1.2 < 0.8) write("PRESS START", W / 2, 150, 12, css(hues[1]));
  }
  if (g.flash > 0) {
    ctx.fillStyle = `rgb(255 80 60 / ${g.flash * 0.4})`;
    ctx.fillRect(-10, -10, W + 20, H + 20);
  }
}

const build = (title: string, message: string, lives: number, sound: boolean, rig: React.RefObject<Rig | null>, tell: (score: number, over: boolean, won: boolean) => void): MachineSetup => (m) => {
  const sideways: V3 = [0, -Math.PI / 2, 0];
  const dark = { color: paint.ink, rough: 0.4, coat: 0.3 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.15 } as const;
  // The outline of the side panels: depth, then height.
  const side: V2[] = rounded([[0.92, 0.08], [0.92, 1.86], [1.42, 2.12], [1.42, 2.44], [0.52, 2.8], [0.16, 4.12], [1.02, 4.36], [1.06, 5.08], [0.72, 5.4], [-1.15, 5.4], [-1.15, 0.08]], 0.08);
  const art = (flip: number) =>
    m.picture(768, 1600, (ctx, c) => {
      ctx.fillStyle = css(blend(paint.ink, c.accent, 0.06));
      ctx.fillRect(0, 0, 768, 1600);
      if (flip < 0) {
        ctx.translate(768, 0);
        ctx.scale(-1, 1);
      }
      const hues = [c.accent, blend(c.accent, paint.amber as Rgb, 0.6), paint.cream, [0.16, 0.6, 0.62] as Rgb];
      // Bands that sweep up from the floor and out over the sign.
      hues.forEach((h, i) => {
        ctx.strokeStyle = css(h);
        ctx.lineWidth = 66;
        ctx.beginPath();
        ctx.moveTo(-60, 1500 - i * 84);
        ctx.bezierCurveTo(420, 1420 - i * 84, 60 + i * 74, 640, 900, 210 + i * 84);
        ctx.stroke();
      });
      ctx.fillStyle = css(c.accent);
      ctx.beginPath();
      ctx.arc(200, 330, 120, 0, 7);
      ctx.fill();
    });
  for (const x of [-1, 1]) {
    m.add(extrude(side, 0.12, 0.03), dark, { at: [x * 1.36, 0, 0], turn: sideways });
    const flat = side.map(([z, y]): V2 => [x > 0 ? -z * 0.97 : z * 0.97, 2.74 + (y - 2.74) * 0.985]);
    m.add(card(flat), { picture: art(x > 0 ? -1 : 1), rough: 0.4, coat: 0.6 }, { at: [x * 1.422, 0, 0], turn: [0, (x * Math.PI) / 2, 0] });
    m.add(tube([...side, side[0]].map(([z, y]): V3 => [x * 1.36, y, z]), 0.05, 8), { color: (c) => c.accent, rough: 0.35, coat: 0.5 });
  }
  // Everything between the panels.
  m.add(box(2.62, 5.3, 0.1), dark, { at: [0, 2.75, -1.08] });
  m.add(box(2.62, 0.1, 1.8), dark, { at: [0, 5.34, -0.2] });
  m.add(box(2.62, 1.9, 0.1), dark, { at: [0, 0.98, 0.84] });
  m.add(box(2.62, 0.08, 0.62), dark, { at: [0, 1.98, 1.1], turn: [-0.45, 0, 0] });
  m.add(box(2.62, 0.36, 0.08), { color: (c) => c.accent, rough: 0.4, coat: 0.6 }, { at: [0, 2.28, 1.38] });

  // Coin door.
  m.add(box(1.12, 1.16, 0.06, 0.02, 0.06), { color: paint.steel, metal: 1, rough: 0.38, finish: "brushed" }, { at: [0, 1.02, 0.91] });
  for (const x of [-0.26, 0.26]) {
    m.add(box(0.34, 0.5, 0.06, 0.02, 0.04), dark, { at: [x, 1.2, 0.94] });
    m.add(box(0.2, 0.26, 0.05, 0.015), { color: (c) => c.accent, glow: 0.75, rough: 0.3, coat: 1 }, { at: [x, 1.25, 0.96] });
    m.add(box(0.025, 0.15, 0.02, 0.005), { color: paint.black }, { at: [x, 1.25, 0.99] });
    m.add(box(0.26, 0.14, 0.05, 0.02), { color: paint.black, rough: 0.8 }, { at: [x, 0.68, 0.93] });
  }

  // Control deck.
  const deck = m.joint([0, 2.585, 0.98], undefined, [0.38, 0, 0]);
  m.add(box(2.62, 0.1, 0.98, 0.03), { color: [0.13, 0.13, 0.15], rough: 0.45, finish: "grain", finishScale: 0.6 }, { on: deck });
  const stick = m.joint([-0.66, 0.05, 0.06], deck);
  m.add(drum(0.21, 0.03, 0.012), { color: paint.black, rough: 0.5 }, { on: deck, at: [-0.66, 0.06, 0.06] });
  m.add(tube([[0, 0, 0], [0, 0.36, 0]], 0.036), chrome, { on: stick });
  m.add(ball(0.13), { color: (c) => c.accent, rough: 0.18, coat: 1, spot: "stick" }, { on: stick, at: [0, 0.44, 0] });
  m.spot("stick", deck, [0.62, 0.6, 0.3], [-0.66, 0.3, 0.06]);
  const press = { fire: 0, start: 0 };
  const buttons = ([["fire", 0.34, 0.14, 0.13, paint.red], ["", 0.7, 0.02, 0.13, paint.amber], ["start", -0.02, -0.3, 0.085, paint.cream]] as const).map(([name, x, z, r, color]) => {
    m.add(drum(r + 0.035, 0.05, 0.015), dark, { on: deck, at: [x, 0.065, z] });
    const b = m.add(drum(r, 0.1, 0.03), { color: color as Rgb, rough: 0.25, coat: 0.9, glow: name === "start" ? 0.3 : 0.12, spot: name || "fire" }, { on: deck, at: [x, 0.1, z] });
    if (name) m.spot(name, b, [r * 2.2, 0.1, r * 2.2]);
    return b;
  });

  // Screen.
  const tilt: V3 = [-0.262, 0, 0];
  const glassAt: V3 = [0, 3.46, 0.29];
  m.add(extrude(rect(2.62, 1.52), 0.1, 0.02, [rect(1.98, 1.4, 0.1)]), dark, { at: glassAt, turn: tilt });
  m.add(extrude(rect(2.2, 1.64, 0.14), 0.2, 0.06, [rect(1.84, 1.34, 0.12)]), { color: paint.black, rough: 0.6 }, { at: [0, 3.445, 0.24], turn: tilt });
  const hues = (): Rgb[] => [blend(m.colors.accent, [1, 1, 1], 0.12), paint.amber as Rgb, [0.4, 0.85, 1], paint.green as Rgb];
  let time = 0;
  const beep = (kind: "shot" | "hit" | "boom" | "hurt" | "win") => {
    if (!sound) return;
    const ctx = audioContext(), at = ctx.currentTime;
    if (kind === "boom" || kind === "hurt") return clack(kind === "boom" ? 420 : 160, kind === "boom" ? 0.22 : 0.6, 0.6);
    const [from, to, long] = { shot: [900, 180, 0.12], hit: [260, 120, 0.05], win: [440, 1320, 0.5] }[kind];
    const tone = new OscillatorNode(ctx, { type: "square", frequency: from }), gain = new GainNode(ctx, { gain: 0.05 });
    tone.frequency.exponentialRampToValueAtTime(to, at + long);
    gain.gain.exponentialRampToValueAtTime(0.001, at + long);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(at + long);
  };
  const game = createGame(message, lives, m.fonts.sans, beep);
  const picture = m.picture(W * 3, H * 3, (ctx) => drawGame(ctx, game, hues(), m.fonts.mono, title, time));
  const screen = { on: 1, noise: 0.02, tear: 0, lines: H };
  m.add(tubeFace(1.94, 1.46, 0.07, 0.06), { picture, glow: 1.2, screen, rough: 0.06 }, { at: [0, 3.445, 0.2], turn: tilt });

  // Speaker and sign.
  m.add(box(2.62, 0.06, 0.94), { color: paint.ink, rough: 0.6, finish: "holes", finishScale: 0.6 }, { at: [0, 4.27, 0.6], turn: [-0.27, 0, 0] });
  const sign = m.picture(1280, 340, (ctx, c) => {
    const g = ctx.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, css(blend(c.accent, paint.ink, 0.72)));
    g.addColorStop(1, css(blend(c.accent, paint.ink, 0.15)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 340);
    ctx.fillStyle = css(blend(c.accent, [1, 1, 1], 0.25), 0.55);
    for (let i = 0; i < 9; i++) ctx.fillRect(0, 210 + i * i * 1.9, 1280, 1.5 + i * 0.5);
    let size = 250;
    do ctx.font = `800 ${(size -= 5)}px ${m.fonts.display}`;
    while (ctx.measureText(title).width > 1120);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 26;
    ctx.strokeStyle = css(paint.ink);
    ctx.strokeText(title, 640, 178);
    ctx.fillStyle = "#fff6e2";
    ctx.fillText(title, 640, 178);
  });
  const lit = m.add(card(rect(2.6, 0.68)), { picture: sign, glow: 0.85, rough: 0.25, coat: 1 }, { at: [0, 4.73, 1.02], turn: [-0.03, 0, 0] });
  for (const y of [4.38, 5.08]) m.add(box(2.62, 0.06, 0.1, 0.02), chrome, { at: [0, y, 1.02] });
  for (const x of [-0.95, 0.95]) for (const z of [-0.8, 0.6]) m.add(drum(0.1, 0.1, 0.02), { color: paint.rubber }, { at: [x, 0.04, z], turn: [0, 0, 0] });

  let near = 0, told = 0, clock = 0;
  rig.current = {
    start() {
      game.start();
      told = 0;
      press.start = 1;
      m.wake();
    },
    steer(by) {
      game.steer = by;
      m.wake();
    },
    fire(on) {
      if (on) press.fire = 1;
      game.firing = on;
      // A tap always gets one shot away.
      // A tap shorter than one frame still fires.
      if (on) game.tapped = true;
      if (on) game.heat = Math.min(game.heat, 0);
      m.wake();
    },
  };
  return (dt) => {
    clock += dt;
    const was = game.mode;
    // With reduced motion the title screen holds still and only the game itself moves.
    if (!m.still || game.mode === "play" || game.sparks.length) time += dt;
    game.step(dt);
    if (game.score !== told && game.mode !== "attract") tell((told = game.score), false, false);
    if (was === "play" && game.mode === "over") tell(game.score, true, game.won);
    picture.draw();
    // Step up to the screen to play, and back again after.
    near = m.ease(near, game.mode === "play" ? 1 : 0, 3.2, dt);
    m.look.zoom = 1 + near * 0.4;
    m.look.yaw = near * 0.36;
    m.look.shift = [0, near * 0.42, 0];
    stick.turn[2] = -game.tilt * 0.36;
    if (game.mode !== "play") game.tilt = m.ease(game.tilt, 0, 12, dt);
    press.fire = m.ease(press.fire, game.firing ? 1 : 0, 20, dt);
    press.start = m.ease(press.start, 0, 9, dt);
    buttons[0].at[1] = 0.1 - press.fire * 0.045;
    buttons[2].at[1] = 0.1 - press.start * 0.04;
    buttons[2].look.glow = game.mode === "play" ? 0.1 : 0.45 + 0.35 * Math.sin(time * 5);
    // The sign's tube flickers now and then.
    lit.look.glow = 0.85 - (Math.sin(clock * 3.1) > 0.985 && !m.still ? 0.4 : 0);
    screen.tear = game.shake * 0.3;
    m.lamps[0] = { at: [0, 3.4, 1.1], color: hues()[1 + (game.flash > 0 ? 0 : 1)], power: 0.55 + game.shake * 0.8 };
    m.lamps[1] = { at: [0, 4.6, 1.9], color: [1, 0.85, 0.7], power: 0.35 };
    return !m.still || game.mode === "play" || near > 0 || press.start > 0 || press.fire > 0 || game.sparks.length > 0;
  };
};

export function ArcadeCabinet({ title = "Lost", message = "PAGE NOT FOUND", lives = 3, sound = false, onScore, onGameOver, className }: ArcadeCabinetProps) {
  const [playing, setPlaying] = React.useState(false);
  const [result, setResult] = React.useState<{ score: number; won: boolean } | null>(null);
  const rig = React.useRef<Rig | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const heard = React.useRef<(score: number, over: boolean, won: boolean) => void>(() => {});
  const setup = React.useCallback<MachineSetup>((m) => build(title, message, lives, sound, rig, (...a) => heard.current(...a))(m), [title, message, lives, sound]);
  React.useEffect(() => {
    heard.current = (score, over, won) => {
      if (!over) return onScore?.(score);
      setPlaying(false);
      setResult({ score, won });
      onGameOver?.(score, won);
    };
  });
  const start = () => {
    if (sound) audioContext();
    rig.current?.start();
    setPlaying(true);
    setResult(null);
    root.current?.querySelector<HTMLElement>("[data-spot=fire]")?.focus({ preventScroll: true });
  };
  const keys = React.useRef(new Set<string>());
  const steer = () => rig.current?.steer((keys.current.has("ArrowRight") ? 1 : 0) - (keys.current.has("ArrowLeft") ? 1 : 0));
  const drag = React.useRef<number | null>(null);
  const letGo = () => {
    drag.current = null;
    rig.current?.steer(0);
  };

  return (
    <div
      ref={root}
      className={cn("mx-auto flex w-full max-w-lg flex-col items-center gap-3", className)}
      onKeyDown={(e) => {
        if (!playing) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          keys.current.add(e.key);
          steer();
        } else if (e.key === " " && !(e.target as Element).closest("[data-spot=start]")) rig.current?.fire(true);
        else return;
        e.preventDefault();
      }}
      onKeyUp={(e) => {
        keys.current.delete(e.key);
        if (e.key === " ") rig.current?.fire(false);
        else steer();
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        keys.current.clear();
        rig.current?.steer(0);
        rig.current?.fire(false);
      }}
    >
      <Machine
        label={`${title}, an arcade game`}
        setup={setup}
        view={VIEW}
        pausable
        // Up close the cabinet runs past the picture, so its edges fade.
        className={cn("aspect-[45/66] w-full", playing && "[mask-image:linear-gradient(transparent,black_12%,black_88%,transparent)]")}
      >
        <Spot
          name="stick"
          label="Joystick: drag, or use the left and right arrow keys"
          className="cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={(e) => {
            drag.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (drag.current !== null) rig.current?.steer(clamp((e.clientX - drag.current) / 26, -1, 1));
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        />
        <Spot
          name="fire"
          label="Fire"
          className="touch-none rounded-full"
          onPointerDown={() => rig.current?.fire(true)}
          onPointerUp={() => rig.current?.fire(false)}
          onPointerLeave={() => rig.current?.fire(false)}
          onPointerCancel={() => rig.current?.fire(false)}
        />
        <Spot name="start" label={playing ? "Start again" : "Start"} className="rounded-full" onClick={start} />
      </Machine>
      <div className="flex min-h-22 flex-col items-center gap-2 text-center">
        <p aria-live="polite" className="text-sm text-muted">
          {playing ? (
            <>
              Arrow keys to move, space to fire<span className="pointer-coarse:hidden">.</span>
              <span className="hidden pointer-coarse:inline">, or use the stick and the red button.</span>
            </>
          ) : result ? (
            `${result.won ? "All clear" : "Game over"}. You scored ${result.score}.`
          ) : (
            "Shoot down every letter."
          )}
        </p>
        {!playing && (
          <button
            type="button"
            onClick={start}
            className="min-h-10 cursor-pointer rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {result ? "Play again" : "Play"}
          </button>
        )}
      </div>
    </div>
  );
}
