"use client";
/**
 * FileTeleport: an upload you can watch happen. The file breaks into pixels on one pad, streams across as progress comes in, and is put back together on the other. If it fails, the pixels fly home.
 *
 * Use when: someone uploads, sends or migrates a file or two and the wait deserves better than a bar.
 *
 * Usage:
 * ```tsx
 * <FileTeleport name="brand-film.mp4" size="248 MB" progress={percent} status={failed ? "error" : "uploading"} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneFrame, type SceneSetup } from "@/lib/scene";

export type FileTeleportProps = {
  name: string;
  /** Already formatted, like "24 MB". */
  size?: string;
  /** 0 to 100. */
  progress: number;
  /** "error" sends everything back to where it came from. */
  status?: "uploading" | "error";
  from?: string;
  to?: string;
  /** Replaces the line for any state. */
  labels?: Partial<Record<"uploading" | "done" | "error", string>>;
  className?: string;
};

const CELL = 4;
type Cell = { col: number; row: number; leaves: number; t: number; arc: number; swirl: number; phase: number; pace: number };

function createPads() {
  let goal = { progress: 0, failed: false, kind: "" };
  let redraw = () => {};
  const setup: SceneSetup = (canvas, _root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const art = document.createElement("canvas");
    let drawn = "";
    let cells: Cell[] = [];
    let grid = "";
    let shown = -1;
    let done = -1;
    let [sending, landing] = [0, 0];

    /** The file itself, as a small page. */
    const drawArt = (f: SceneFrame, sw: number, sh: number) => {
      const { surface, foreground, accent, border } = f.colors;
      Object.assign(art, { width: Math.round(sw * f.dpr), height: Math.round(sh * f.dpr) });
      const c = art.getContext("2d")!;
      c.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
      const fold = sw * 0.24;
      const page = () => {
        c.beginPath();
        c.moveTo(7, 0.75);
        c.lineTo(sw - fold, 0.75);
        c.lineTo(sw - 0.75, fold);
        c.lineTo(sw - 0.75, sh - 7);
        c.quadraticCurveTo(sw - 0.75, sh - 0.75, sw - 7, sh - 0.75);
        c.lineTo(7, sh - 0.75);
        c.quadraticCurveTo(0.75, sh - 0.75, 0.75, sh - 7);
        c.lineTo(0.75, 7);
        c.quadraticCurveTo(0.75, 0.75, 7, 0.75);
        c.closePath();
      };
      page();
      c.fillStyle = surface.css;
      c.fill();
      c.save();
      c.clip();
      // A picture on the page, so there is something to recognise as it comes back together.
      const [px, py, pw, ph] = [sw * 0.14, sh * 0.2, sw * 0.72, sh * 0.34];
      const sky = c.createLinearGradient(0, py, 0, py + ph);
      sky.addColorStop(0, mix(accent, surface, 0.72).css);
      sky.addColorStop(1, mix(accent, surface, 0.35).css);
      c.fillStyle = sky;
      c.fillRect(px, py, pw, ph);
      c.fillStyle = mix(accent, surface, 0.9).css;
      c.beginPath();
      c.arc(px + pw * 0.72, py + ph * 0.32, ph * 0.15, 0, Math.PI * 2);
      c.fill();
      for (const [at, tall, tone] of [[0.3, 0.72, 0], [0.72, 0.48, 0.3]]) {
        c.fillStyle = mix(accent, foreground, tone).css;
        c.beginPath();
        c.moveTo(px + pw * (at - 0.42), py + ph);
        c.lineTo(px + pw * at, py + ph * (1 - tall));
        c.lineTo(px + pw * (at + 0.42), py + ph);
        c.fill();
      }
      c.fillStyle = surface.css;
      c.fillRect(0, py, px, ph);
      c.fillRect(px + pw, py, sw, ph);
      c.fillStyle = mix(surface, foreground, 0.2).css;
      for (const [i, wide] of [0.72, 0.72, 0.44].entries()) {
        c.beginPath();
        c.roundRect(px, sh * 0.62 + i * sh * 0.065, sw * wide, Math.max(2.5, sh * 0.024), 2);
        c.fill();
      }
      c.font = `700 ${Math.max(9, sw * 0.105)}px ${f.font}`;
      c.fillStyle = foreground.css;
      c.textBaseline = "alphabetic";
      c.fillText(goal.kind, px, sh * 0.93);
      c.restore();
      page();
      c.strokeStyle = mix(border, foreground, 0.25).css;
      c.lineWidth = 1.5;
      c.stroke();
      c.beginPath();
      c.moveTo(sw - fold, 0.75);
      c.lineTo(sw - fold, fold - 4);
      c.quadraticCurveTo(sw - fold, fold, sw - fold + 4, fold);
      c.lineTo(sw - 0.75, fold);
      c.closePath();
      c.fillStyle = mix(surface, foreground, 0.12).css;
      c.fill();
      c.stroke();
    };

    const pad = (f: SceneFrame, x: number, y: number, rx: number, power: number, up: number) => {
      const { accent, foreground, surface } = f.colors;
      const ry = rx * 0.24;
      ctx.fillStyle = "rgb(0 0 0 / 0.16)";
      ctx.beginPath();
      ctx.ellipse(x, y + 17, rx * 1.12, ry * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      // A thick disc.
      const side = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
      side.addColorStop(0, mix(surface, foreground, 0.16).css);
      side.addColorStop(0.35, mix(surface, foreground, 0.05).css);
      side.addColorStop(1, mix(surface, foreground, 0.36).css);
      ctx.fillStyle = side;
      ctx.beginPath();
      ctx.ellipse(x, y + 11, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(x - rx, y);
      ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mix(surface, foreground, 0.1).css;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = alpha(foreground, 0.2);
      ctx.lineWidth = 1;
      ctx.stroke();
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.8);
      glow.addColorStop(0, alpha(accent, 0.2 + power * 0.7));
      glow.addColorStop(1, alpha(accent, 0));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.24);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = mix(surface, accent, 0.45 + power * 0.55).css;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (power < 0.02) return;
      // The beam, with rings travelling along it.
      const tall = f.height * 0.72;
      const beam = ctx.createLinearGradient(0, y, 0, y - tall);
      beam.addColorStop(0, alpha(accent, 0.34 * power));
      beam.addColorStop(1, alpha(accent, 0));
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - rx * 0.8, y);
      ctx.lineTo(x - rx * 0.98, y - tall);
      ctx.lineTo(x + rx * 0.98, y - tall);
      ctx.lineTo(x + rx * 0.8, y);
      ctx.ellipse(x, y, rx * 0.8, ry * 0.8, 0, 0, Math.PI);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const k = (((f.time * 0.55 * up + i / 4) % 1) + 1) % 1;
        ctx.strokeStyle = alpha(accent, 0.75 * power * Math.sin(k * Math.PI));
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x, y - k * tall * 0.85, rx * (0.8 + k * 0.16), ry * (0.8 + k * 0.16), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    return {
      draw(f) {
        const { width: w, height: h, colors } = f;
        const { accent, foreground, surface, background } = colors;
        const sw = Math.round(clamp(w * 0.2, 64, 116) / CELL) * CELL;
        const sh = Math.round((sw * 1.3) / CELL) * CELL;
        const [cols, rows] = [sw / CELL, sh / CELL];
        const look = [sw, f.dpr, surface.css, accent.css, foreground.css, goal.kind, f.font].join("|");
        if (look !== drawn) {
          drawn = look;
          drawArt(f, sw, sh);
        }
        const target = goal.failed ? 0 : clamp(goal.progress / 100);
        if (shown < 0 || f.still) shown = target;
        else shown = damp(shown, target, target < shown ? 5 : 7, f.dt);
        if (Math.abs(shown - target) < 0.002) shown = target;
        if (grid !== `${cols}x${rows}`) {
          grid = `${cols}x${rows}`;
          const random = seeded(9);
          cells = Array.from({ length: cols * rows }, (_, i) => {
            const [col, row] = [i % cols, Math.floor(i / cols)];
            const leaves = 0.02 + (row / rows) * 0.66 + random() * 0.24;
            return { col, row, leaves, t: shown > leaves ? 1 : 0, arc: 0.55 + random() * 0.75, swirl: (random() - 0.5) * 2, phase: random() * 6.3, pace: 0.8 + random() * 0.45 };
          });
        }

        begin2d(ctx, f);
        const rx = sw * 0.78;
        const [ax, bx] = [Math.max(rx + 8, w * 0.2), Math.min(w - rx - 8, w * 0.8)];
        const base = h - 40;
        const float = (phase: number) => (f.still ? 0 : Math.sin(f.time * 1.6 + phase) * 4);
        const [ay, by] = [base - 30 - sh + float(0), base - 30 - sh + float(1.7)];

        let flying = 0;
        let home = 0;
        for (const cell of cells) {
          if (f.still) cell.t = clamp((shown - cell.leaves) / 0.09 + (shown === 1 ? 1 : 0));
          else if (shown > cell.leaves) cell.t = Math.min(1, cell.t + (f.dt / 1.6) * cell.pace);
          else cell.t = Math.max(0, cell.t - (f.dt / 0.9) * cell.pace);
          if (cell.t > 0 && cell.t < 1) flying++;
          if (cell.t < 1) home++;
        }
        const whole = home === 0;
        done = !whole ? -1 : f.still ? 9 : done < 0 ? 0 : done + f.dt;
        const busy = flying > 0 ? 1 : 0;
        sending = f.still ? busy : damp(sending, busy, 5, f.dt);
        landing = f.still ? busy : damp(landing, busy || (done >= 0 && done < 0.5) ? 1 : 0, 4, f.dt);
        const way = goal.failed ? -1 : 1;
        pad(f, ax, base, rx, sending, way);
        pad(f, bx, base, rx, landing, -way);

        // Where it will land.
        ctx.globalAlpha = whole ? 0 : 1;
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = alpha(foreground, 0.3);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(bx - sw / 2, by, sw, sh, 7);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        const piece = CELL * f.dpr;
        const paint = (cell: Cell, x: number, y: number, size: number) =>
          ctx.drawImage(art, cell.col * piece, cell.row * piece, piece, piece, x, y, size, size);
        const pop = done >= 0 && done < 0.6 ? 1 + Math.sin(clamp(done / 0.45) * Math.PI) * 0.09 : 1;
        // Resting cells first, a hair larger so no seams show.
        ctx.save();
        if (pop !== 1) {
          ctx.translate(bx, by + sh);
          ctx.scale(pop, pop);
          ctx.translate(-bx, -by - sh);
        }
        if (whole) ctx.drawImage(art, bx - sw / 2, by, sw, sh);
        else if (home === cells.length && flying === 0) ctx.drawImage(art, ax - sw / 2, ay, sw, sh);
        else
          for (const cell of cells) {
            if (cell.t === 0) paint(cell, ax - sw / 2 + cell.col * CELL, ay + cell.row * CELL, CELL + 0.4);
            else if (cell.t === 1) paint(cell, bx - sw / 2 + cell.col * CELL, by + cell.row * CELL, CELL + 0.4);
          }
        ctx.restore();
        const hot = mix(accent, { css: "", rgb: [1, 1, 1] }, 0.45).css;
        if (flying)
          for (const cell of cells) {
            const t = cell.t;
            if (t === 0 || t === 1) continue;
            const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
            const middle = Math.sin(t * Math.PI);
            // Cells squeeze into a stream, whirl, and fan out again.
            const squeeze = 1 - middle * 0.72;
            const sx = lerp(ax, bx, e) + (cell.col - cols / 2) * CELL * squeeze;
            const rise = (4 * e * (1 - e)) * h * 0.2 * cell.arc;
            const sy = lerp(ay, by, e) + sh / 2 + (cell.row - rows / 2) * CELL * squeeze - rise;
            const spin = t * 9 + cell.phase;
            const x = sx + Math.cos(spin) * cell.swirl * 15 * middle;
            const y = sy + Math.sin(spin) * cell.swirl * 20 * middle;
            const size = CELL * (1 - middle * 0.38);
            const heat = clamp(middle * 1.7);
            if (heat < 1) paint(cell, x, y, size);
            ctx.globalAlpha = heat;
            ctx.fillStyle = cell.phase > 4.6 ? hot : accent.css;
            ctx.fillRect(x, y, size, size);
            if (cell.phase > 5.3) {
              // A few leave streaks.
              ctx.globalAlpha = heat * 0.3;
              ctx.fillRect(x - 15 * middle * way, y + size * 0.3, 15 * middle, size * 0.4);
            }
            ctx.globalAlpha = 1;
          }

        if (done >= 0) {
          const wave = clamp(done / 0.8);
          if (wave < 1) {
            ctx.strokeStyle = alpha(accent, 1 - wave);
            ctx.lineWidth = 3 * (1 - wave) + 0.5;
            ctx.beginPath();
            ctx.ellipse(bx, base, rx * (0.8 + wave * 0.75), rx * 0.24 * (0.8 + wave * 0.75), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          // A seal on the corner.
          const s = clamp((done - 0.2) / 0.4);
          const grow = s === 0 ? 0 : 1 + 2.7 * (s - 1) ** 3 + 1.7 * (s - 1) ** 2;
          ctx.save();
          ctx.translate(bx + sw / 2 - 6, by + sh - 6);
          ctx.scale(grow, grow);
          ctx.fillStyle = background.css;
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = accent.css;
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
          const bright = accent.rgb[0] * 0.3 + accent.rgb[1] * 0.59 + accent.rgb[2] * 0.11 > 0.55;
          ctx.strokeStyle = bright ? "#111" : "#fff";
          ctx.lineWidth = 3;
          ctx.lineCap = ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(-6, 0.5);
          ctx.lineTo(-1.8, 5);
          ctx.lineTo(6.5, -4.5);
          ctx.stroke();
          ctx.restore();
        }
      },
    };
  };
  return {
    setup,
    set(next: typeof goal) {
      goal = next;
      redraw();
    },
  };
}

export function FileTeleport({ name, size, progress, status = "uploading", from = "This device", to = "Cloud", labels, className }: FileTeleportProps) {
  const [pads] = React.useState(createPads);
  const failed = status === "error";
  const shown = Math.floor(clamp(progress, 0, 100));
  const kind = (name.includes(".") ? name.split(".").pop()! : "file").slice(0, 4).toUpperCase();
  React.useEffect(() => pads.set({ progress: shown, failed, kind }), [pads, shown, failed, kind]);
  const state = failed ? "error" : shown === 100 ? "done" : "uploading";
  const line = labels?.[state] ?? { uploading: "Uploading", done: "Upload finished", error: "Upload failed. Your file is safe on this side." }[state];
  return (
    <div className={cn("w-full max-w-xl text-foreground", className)}>
      <div role="progressbar" className="sr-only" aria-label={`Uploading ${name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} aria-valuetext={failed ? "Failed" : `${shown}%`} />
      <Scene setup={pads.setup} className="h-72 w-full" />
      <div aria-hidden className="flex justify-between gap-6 px-[2%] text-center text-sm text-muted">
        <span className="w-[36%]">{from}</span>
        <span className="w-[36%]">{to}</span>
      </div>
      <div className="mt-6 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-medium">{name}</p>
          <p role="status" className={cn("mt-0.5 text-sm", state === "done" ? "text-success" : state === "error" ? "text-danger" : "text-muted")}>{line}</p>
        </div>
        <p aria-hidden className="shrink-0 text-right">
          <span className="display block text-3xl tabular-nums">{shown}%</span>
          {size && <span className="text-sm text-muted">{size}</span>}
        </p>
      </div>
    </div>
  );
}
