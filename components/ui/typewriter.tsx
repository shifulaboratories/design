"use client";
/**
 * Typewriter: a message form as a typewriter. Keys drop, type bars strike, the carriage moves and the letter is pulled out when it is sent.
 *
 * Use when: asking for one written message, like a contact note, a guest book entry or a testimonial.
 *
 * Usage:
 * ```tsx
 * <Typewriter label="Write to us" onSend={async (text) => await saveMessage(text)} />
 * ```
 */
import * as React from "react";
import {
  Machine, box, card, circle, clack, css, ding, drum, extrude, paint, rect, rounded, sheet, spotClass, tube,
  type Joint, type MachineSetup, type MachineView, type Mesh, type Part, type V2, type V3,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type TypewriterProps = {
  /** Names the text box. */
  label: string;
  /** Already on the page when it arrives. People can type over it. */
  greeting?: string;
  sendLabel?: string;
  /** Said after the letter is sent. */
  sentMessage?: string;
  /** Gets the finished text. Return a promise to hold the letter until it is saved; if it rejects, the letter stays. */
  onSend?: (text: string) => void | Promise<unknown>;
  /** Keys, bell and paper noise while typing. */
  sound?: boolean;
  className?: string;
};

type Rig = { write: (text: string, key?: string) => void; press: (key: string) => void; pull: () => void; nearest: (x: number, y: number) => string | null };

const VIEW: MachineView = { target: [0, 1.6, 0.2], size: [7.7, 5.6], yaw: 0.22, pitch: 0.46, lens: 24 };
const COLUMNS = 26, LINES = 9;
const ROWS = ["1234567890", "qwertyuiop", "asdfghjkl'", "zxcvbnm,.?"];
const KEYS = [...ROWS.join("")];
const PAPER = { width: 2.9, height: 2.75, line: 0.205, char: 0.1, top: 0.34 };

/** Breaks text the way the carriage does: at 26 characters, between words where it can. */
function layOut(text: string) {
  const lines: string[] = [];
  for (const block of text.split("\n")) {
    let line = "";
    for (const word of block.split(/(?<= )/)) {
      if ((line + word).trimEnd().length > COLUMNS && line) {
        lines.push(line);
        line = "";
      }
      line += word;
      while (line.trimEnd().length > COLUMNS) {
        lines.push(line.slice(0, COLUMNS));
        line = line.slice(COLUMNS);
      }
    }
    lines.push(line);
  }
  return lines;
}

const build = (start: string, sound: boolean, rig: React.RefObject<Rig | null>): MachineSetup => (m) => {
  const shell = { color: paint.cream, rough: 0.36, coat: 0.7 } as const;
  const accent = (c: { accent: V3 }) => c.accent;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.15 } as const;
  const sideways: V3 = [0, -Math.PI / 2, 0];
  const base: V2[] = rounded([[2.35, 0.06], [2.35, 0.42], [0.6, 1.16], [0.45, 1.36], [-1.75, 1.36], [-1.75, 0.06]], 0.16);
  m.add(extrude(base, 4.7, 0.12, [], 5), shell, { turn: sideways });
  m.add(box(4.3, 0.12, 3.7, 0.04), { color: paint.rubber, rough: 0.8 }, { at: [0, 0.06, 0.3] });
  const shoulder: V2[] = rounded([[0.5, 1.0], [0.42, 1.72, 0.3], [-0.35, 2.02, 0.4], [-1.75, 1.86, 0.3], [-1.75, 1.0]], 0.14);
  for (const x of [-1.72, 1.72]) m.add(extrude(shoulder, 1.26, 0.13, [], 5), shell, { at: [x, 0, 0], turn: sideways });
  m.add(box(2.5, 0.6, 0.3, 0.1), shell, { at: [0, 1.5, -1.58] });
  // Ribbon spools.
  for (const x of [-1.72, 1.72]) {
    m.add(drum(0.33, 0.08, 0.03), { color: accent, rough: 0.3, coat: 0.5 }, { at: [x, 1.98, 0.02], turn: [0.36, 0, 0] });
    m.add(drum(0.1, 0.16, 0.03), chrome, { at: [x, 2.0, 0.03], turn: [0.36, 0, 0] });
  }
  const badge = m.picture(512, 96, (ctx) => {
    ctx.fillStyle = css(paint.brass);
    ctx.font = `600 58px ${m.fonts.display}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Courier 26", 256, 50);
  });
  m.add(card(rect(1.5, 0.28)), { picture: badge, opacity: 0.99, metal: 0.6, rough: 0.3 }, { at: [0, 0.27, 2.352] });

  // Type basket: a dark well with a fan of type bars.
  m.add(box(2.16, 0.06, 1.9, 0.02), { color: paint.black, rough: 0.7 }, { at: [0, 1.37, -0.45] });
  const bars: { joint: Joint; hit: number }[] = [];
  const bar = tube([[0, 0, 0], [0, 0.02, 0.5], [0, 0.05, 0.78]], 0.013, 5), head = box(0.045, 0.1, 0.05, 0.01);
  for (let i = 0; i < 40; i++) {
    const a = ((i / 39) * 2 - 1) * 1.15;
    const joint = m.joint([Math.sin(a) * 0.32, 1.46, -0.62 + Math.cos(a) * 0.3], undefined, [-0.12, a, 0]);
    m.add(bar, { color: paint.steel, metal: 1, rough: 0.3 }, { on: joint });
    m.add(head, { color: paint.steel, metal: 1, rough: 0.35 }, { on: joint, at: [0, 0.07, 0.79] });
    bars.push({ joint, hit: 0 });
  }

  // Keys.
  const legends = m.picture(1024, 1024, (ctx) => {
    ctx.fillStyle = css(paint.cream);
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.fillStyle = css(paint.ink);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 78px ${m.fonts.sans}`;
    KEYS.forEach((k, i) => ctx.fillText(k.toUpperCase(), ((i % 7) + 0.5) * (1024 / 7), (Math.floor(i / 7) + 0.52) * (1024 / 7)));
  });
  const ring = drum(0.158, 0.07, 0.022, { sides: 28 }), cap = card(circle(0.128, 0, 0, 28)), stem = tube([[0, -0.4, 0], [0, 0, 0]], 0.03, 6);
  const keys = new Map<string, { joint: Joint; y: number; down: number }>();
  ROWS.forEach((row, r) =>
    [...row].forEach((k, i) => {
      const z = 0.74 + r * 0.355, y = 1.24 - r * 0.118 + 0.17, x = (i - 4.5) * 0.4 + r * 0.09 - 0.13;
      const joint = m.joint([x, y, z], undefined, [0.22, 0, 0]);
      m.add(ring, chrome, { on: joint });
      m.add(stem, { color: paint.ink, rough: 0.4 }, { on: joint });
      const at = KEYS.indexOf(k);
      m.add(cap, { picture: legends, crop: [(at % 7) / 7, 1 - (Math.floor(at / 7) + 1) / 7, 1 / 7, 1 / 7], coat: 0.9, rough: 0.5 }, { on: joint, at: [0, 0.037, 0], turn: [-Math.PI / 2, 0, 0] });
      keys.set(k, { joint, y, down: 0 });
    }),
  );
  const space = m.joint([0, 0.86, 2.14], undefined, [0.22, 0, 0]);
  m.add(box(2.3, 0.1, 0.24, 0.045), { color: accent, rough: 0.3, coat: 0.6 }, { on: space });
  keys.set(" ", { joint: space, y: 0.86, down: 0 });

  // The carriage and the sheet in it.
  const carriage = m.joint([0, 2.26, -1.02]);
  const along: V3 = [0, 0, Math.PI / 2];
  m.add(drum(0.28, 3.7, 0.03), { color: paint.rubber, rough: 0.55 }, { on: carriage, turn: along });
  for (const x of [-1.98, 1.98]) {
    m.add(drum(0.2, 0.26, 0.05), { color: paint.ink, rough: 0.3, coat: 0.5 }, { on: carriage, at: [x * 1.06, 0, 0], turn: along });
    m.add(box(0.14, 0.62, 0.8, 0.06), shell, { on: carriage, at: [x * 0.95, -0.04, -0.06] });
  }
  m.add(box(3.76, 0.1, 0.5, 0.04), { color: paint.steel, metal: 1, rough: 0.3 }, { on: carriage, at: [0, -0.36, -0.06] });
  m.add(tube([[-1.82, 0.36, 0.24], [1.82, 0.36, 0.24]], 0.025), chrome, { on: carriage });
  for (const x of [-1.82, 1.82]) m.add(tube([[x, 0.36, 0.24], [x, 0.1, 0]], 0.025), chrome, { on: carriage });
  for (const x of [-0.9, 0.9]) m.add(drum(0.05, 0.22, 0.015), { color: paint.rubber, rough: 0.6 }, { on: carriage, at: [x, 0.36, 0.24], turn: along });
  const lever = m.joint([-1.95, 0.2, 0.2], carriage);
  m.add(tube([[0, 0, 0], [-0.25, 0.12, 0.2], [-0.5, 0.12, 0.55]], 0.04), chrome, { on: lever });
  // A guide where the letters land.
  for (const x of [-0.13, 0.13]) m.add(box(0.05, 0.34, 0.03, 0.012), chrome, { at: [x, 2.1, -0.66] });

  let text = layOut(start), row = text.length - 1;
  const paper = m.picture(1160, 1100, (ctx) => {
    const sx = 1160 / PAPER.width, sy = 1100 / PAPER.height;
    ctx.fillStyle = css(paint.paper);
    ctx.fillRect(0, 0, 1160, 1100);
    ctx.fillStyle = "rgb(28 26 34)";
    ctx.textAlign = "center";
    ctx.font = `500 ${(PAPER.char / 0.6) * sx}px ${m.fonts.mono}`;
    text.forEach((line, r) =>
      [...line].forEach((char, c) => {
        // Worn type: each letter sits a hair off the line.
        const wobble = Math.sin(char.charCodeAt(0) * 7.3 + c * 1.7) * 0.004;
        ctx.globalAlpha = 0.86 + 0.14 * Math.sin(char.charCodeAt(0) * 3.1 + c * 5);
        ctx.fillText(char, ((c - (COLUMNS - 1) / 2) * PAPER.char + PAPER.width / 2) * sx, (PAPER.top + r * PAPER.line + wobble) * sy);
      }),
    );
  });
  // One sheet per line of text, longer each time, so it curls over the roller properly.
  const START = -0.42, R = 0.292, FEED = R * -START;
  const lengthOf = (r: number) => Math.min(PAPER.height, FEED + PAPER.top + r * PAPER.line);
  const sheets = new Map<number, Mesh>();
  const sheetFor = (r: number) => {
    if (!sheets.has(r)) {
      const long = lengthOf(r), points: V3[] = [];
      let y = Math.sin(START) * R, z = Math.cos(START) * R, lean = START;
      for (let i = 0; i <= 40; i++) {
        points.push([0, y, z]);
        const step = long / 40, far = (i + 1) * step;
        lean = far < R * (0.24 - START) ? START + far / R : 0.24 + (far - R * (0.24 - START)) * 0.13;
        y += Math.cos(lean) * step;
        z -= Math.sin(lean) * step;
      }
      sheets.set(r, sheet((u, v) => {
        const p = points[Math.round(v * 40)];
        return [(u - 0.5) * PAPER.width, p[1], p[2]];
      }, 2, 40));
    }
    return sheets.get(r)!;
  };
  const page: Part = m.add(sheetFor(row), { picture: paper, rough: 0.9 }, { on: carriage });
  const place = () => {
    page.mesh = sheetFor(row);
    page.look.crop = [0, 1 - lengthOf(row) / PAPER.height, 1, lengthOf(row) / PAPER.height];
  };
  place();
  m.spot("paper", carriage, [PAPER.width, 1.7, 0.1], [0, 0.95, 0.1]);

  const goalX = () => ((COLUMNS - 1) / 2 - Math.min(text.at(-1)!.length, COLUMNS)) * PAPER.char;
  let x = goalX(), feed = 0, away = 0, leaving = false, swing = 0;
  carriage.at[0] = x;
  const strike = (key: string) => {
    const k = keys.get(key.toLowerCase());
    if (k) k.down = 1;
    if (key !== " " && key.length === 1) bars[(key.toLowerCase().charCodeAt(0) * 17) % bars.length].hit = 1;
    if (sound) clack(key === " " ? 700 : 1500 + Math.random() * 500, 0.045, 0.3);
    m.wake();
  };
  rig.current = {
    write(next, key) {
      text = layOut(next);
      paper.draw();
      const to = Math.max(0, text.length - 1);
      if (to !== row) {
        feed = to > row ? PAPER.line : 0;
        if (to > row) {
          swing = 1;
          if (sound) ding();
        }
        row = to;
        place();
      }
      if (key) strike(key);
      m.wake();
    },
    press: strike,
    pull() {
      leaving = true;
      away = 0;
      if (sound) clack(3200, 0.35, 0.12);
      m.wake();
    },
    nearest(px, py) {
      let best: string | null = null, near = Infinity;
      for (const [k, { joint }] of keys) {
        const [kx, ky] = m.project(joint), wide = k === " " ? Math.abs(m.project(joint, [1.1, 0, 0])[0] - kx) : 0;
        const d = Math.hypot(Math.max(0, Math.abs(px - kx) - wide), py - ky);
        if (d < near) [best, near] = [k, d];
      }
      return best;
    },
  };
  // The still picture catches one letter in the air.
  if (m.still) {
    bars[23].joint.turn[0] = -1.1;
    keys.get("h")!.joint.at[1] -= 0.09;
  }
  return (dt) => {
    let busy = false;
    for (const k of keys.values()) {
      if (!k.down) continue;
      k.down = m.ease(k.down, 0, 15, dt);
      k.joint.at[1] = k.y - 0.12 * k.down;
      busy = true;
    }
    for (const b of bars) {
      if (!b.hit) continue;
      b.hit = m.ease(b.hit, 0, 17, dt);
      b.joint.turn[0] = -0.12 - 1.85 * Math.min(1, b.hit * 1.15);
      busy = true;
    }
    x = m.ease(x, goalX(), swing > 0.1 ? 9 : 26, dt);
    swing = m.ease(swing, 0, 5, dt);
    feed = m.ease(feed, 0, 14, dt);
    lever.turn[1] = -swing * 0.7;
    carriage.at[0] = x;
    if (leaving) {
      away = m.still ? 1 : Math.min(1, away + dt * 1.25);
      if (away >= 1) {
        leaving = false;
        text = [""];
        row = 0;
        paper.draw();
        place();
        feed = 0.5;
      }
    }
    const up = leaving ? away ** 2.2 : 0;
    page.at = [up * 0.5, -feed + up * 5.5, up * 1.2];
    page.turn = [-up * 0.5, 0, -up * 0.35];
    return busy || leaving || feed > 0 || swing > 0 || x !== goalX();
  };
};

export function Typewriter({ label, greeting = "", sendLabel = "Send letter", sentMessage = "Sent. Thank you for writing.", onSend, sound = false, className }: TypewriterProps) {
  const [value, setValue] = React.useState(greeting);
  const [state, setState] = React.useState<"idle" | "sending" | "sent" | "failed">("idle");
  const rig = React.useRef<Rig | null>(null);
  const box = React.useRef<HTMLTextAreaElement>(null);
  const setup = React.useCallback<MachineSetup>((m) => build(greeting, sound, rig)(m), [greeting, sound]);

  const write = (next: string, key?: string) => {
    if (layOut(next).length > LINES) return;
    setValue(next);
    setState("idle");
    rig.current?.write(next, key);
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || state === "sending") return box.current?.focus();
    setState("sending");
    try {
      await onSend?.(value.trim());
      rig.current?.pull();
      setValue("");
      setState("sent");
    } catch {
      setState("failed");
    }
  };

  return (
    <form onSubmit={send} className={cn("mx-auto flex w-full max-w-3xl flex-col items-center gap-3", className)}>
      <Machine
        label="Typewriter"
        setup={setup}
        view={VIEW}
        className="aspect-[70/56] w-full"
      >
        {/* The keys can be clicked too. They repeat the keyboard, so screen readers skip them. */}
        <div
          aria-hidden
          className="absolute inset-x-[14%] top-[56%] bottom-[4%] cursor-pointer group-data-failed/machine:hidden"
          onPointerDown={(e) => {
            const frame = e.currentTarget.parentElement!.getBoundingClientRect();
            const key = rig.current?.nearest(e.clientX - frame.left, e.clientY - frame.top);
            if (key) write(value + key, key);
            e.preventDefault();
          }}
        />
        <label data-spot="paper" className={cn(spotClass, "cursor-text focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent")}>
          <span className="sr-only group-data-failed/machine:not-sr-only">{label}</span>
          <textarea
            ref={box}
            value={value}
            rows={4}
            onChange={(e) => {
              const next = e.target.value;
              write(next, next.length > value.length ? next.at(-1) : undefined);
            }}
            onSelect={(e) => {
              // The carriage only goes forwards, so the caret stays at the end.
              const end = e.currentTarget.value.length;
              if (e.currentTarget.selectionStart === e.currentTarget.selectionEnd && e.currentTarget.selectionEnd !== end) e.currentTarget.setSelectionRange(end, end);
            }}
            className="size-full cursor-text resize-none text-base opacity-0 outline-none group-data-failed/machine:opacity-100"
          />
        </label>
      </Machine>
      <button
        type="submit"
        disabled={state === "sending"}
        className="min-h-10 cursor-pointer rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60"
      >
        {state === "sending" ? "Sending" : sendLabel}
      </button>
      <p role="status" className="min-h-5 text-sm text-muted">
        {state === "sent" ? sentMessage : state === "failed" ? "It didn't go through. Your letter is still here, so try again." : ""}
      </p>
    </form>
  );
}
