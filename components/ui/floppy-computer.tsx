"use client";
/**
 * FloppyComputer: an all-in-one computer from 1985. Put in a disk and its file loads line by line on a glowing screen.
 *
 * Use when: letting people browse a few pieces of text, like case studies, services or an about page, as disks they load.
 *
 * Usage:
 * ```tsx
 * <FloppyComputer
 *   disks={[{ label: "About", text: "We are four people in a small studio.\nWe build tools.", href: "/about" }]}
 * />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Machine, Spot, blend, box, card, clack, css, extrude, paint, rect, tube, tubeFace,
  type MachineSetup, type MachineView, type Rgb, type V3, useSame,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type Floppy = {
  /** Written on the disk and shown as the heading. */
  label: string;
  /** Up to about 60 words. New lines are kept. */
  text: string;
  href?: string;
};

export type FloppyComputerProps = {
  /** Two to five disks. */
  disks: Floppy[];
  /** Name on the case. */
  model?: string;
  /** Shown before a disk goes in. */
  greeting?: string;
  linkLabel?: string;
  /** Disk drive noises. */
  sound?: boolean;
  onLoad?: (disk: number) => void;
  className?: string;
};

type Rig = { load: (disk: number | null) => void };

const VIEW: MachineView = { target: [0.3, 1.7, 0.4], size: [7.6, 5.3], yaw: 0.2, pitch: 0.24, lens: 25 };
const PC_X = -1.05;
const COLUMNS = 26, ROWS = 11;

function wrap(text: string) {
  return text.split("\n").flatMap((block) => {
    const lines = [""];
    for (const word of block.split(" ")) {
      const line = lines.at(-1)!;
      if ((line + " " + word).trim().length > COLUMNS) lines.push(word);
      else lines[lines.length - 1] = line ? `${line} ${word}` : word;
    }
    return lines;
  });
}

const build = (disks: Floppy[], model: string, greeting: string, sound: boolean, rig: React.RefObject<Rig | null>, read: (disk: number) => void): MachineSetup => (m) => {
  const pc = m.joint([PC_X, 0, 0]);
  const shell = { color: paint.putty, rough: 0.55, finish: "grain", finishScale: 0.8 } as const;
  const dark = { color: paint.ink, rough: 0.5 } as const;
  const leaned = m.joint([0, 0.22, 0], pc, [-0.05, 0, 0]);
  m.add(box(2.9, 0.3, 2.1, 0.06), { ...shell, color: blend(paint.putty, [0, 0, 0], 0.18) }, { on: pc, at: [0, 0.15, -0.2] });
  m.add(extrude(rect(3.3, 3.5, 0.2), 2.4, 0.11, [], 5), shell, { on: leaned, at: [0, 1.82, -0.25] });
  const face = m.joint([0, 1.82, 0.95], leaned);
  m.add(extrude(rect(3.1, 3.3, 0.14), 0.1, 0.04, [rect(2.5, 1.94, 0.16, 0, 0.48), rect(1.3, 0.13, 0.03, 0.6, -0.98)]), { ...shell, color: blend(paint.putty, [1, 1, 1], 0.25) }, { on: face, at: [0, 0, 0.04] });
  m.add(extrude(rect(2.54, 1.98, 0.18), 0.2, 0.065, [rect(2.24, 1.68, 0.16)]), dark, { on: face, at: [0, 0.48, 0.06] });
  m.add(box(1.34, 0.17, 0.06), { color: paint.black, rough: 0.9 }, { on: face, at: [0.6, -0.98, -0.02] });
  m.add(box(0.34, 0.05, 0.03, 0.01), { color: blend(paint.putty, [0, 0, 0], 0.3), rough: 0.6 }, { on: face, at: [0.6, -1.1, 0.09] });
  const light = m.add(box(0.1, 0.05, 0.03, 0.01), { color: paint.green, glow: 0 }, { on: face, at: [1.36, -0.98, 0.09] });
  const badge = m.picture(512, 128, (ctx, c) => {
    ctx.fillStyle = css(c.accent);
    ctx.beginPath();
    ctx.roundRect(4, 34, 60, 60, 14);
    ctx.fill();
    ctx.fillStyle = css(paint.ink, 0.8);
    ctx.font = `600 58px ${m.fonts.display}`;
    ctx.textBaseline = "middle";
    ctx.fillText(model, 88, 67);
  });
  m.add(card(rect(1.3, 0.325)), { picture: badge, opacity: 0.99, rough: 0.6 }, { on: face, at: [-0.72, -1.0, 0.093] });
  for (let i = 0; i < 9; i++) m.add(box(1.7, 0.03, 0.07, 0.01), dark, { on: leaned, at: [0, 3.575, -0.45 - i * 0.12] });

  // Screen.
  type Mode = "prompt" | "reading" | "text";
  let mode: Mode = "prompt", inside: number | null = null, progress = 0, typed = 0, blink = true;
  let lines: string[] = [];
  const phosphor = (): Rgb => blend(m.colors.accent, [1, 1, 1], 0.45);
  const picture = m.picture(768, 576, (ctx) => {
    const ink = phosphor();
    ctx.fillStyle = css(blend([0.02, 0.022, 0.025], ink, 0.035));
    ctx.fillRect(0, 0, 768, 576);
    const step = 43, left = 62, top = 72;
    ctx.fillStyle = css(ink);
    ctx.font = `600 ${(768 - left * 2) / COLUMNS / 0.6}px ${m.fonts.mono}`;
    ctx.textBaseline = "middle";
    const put = (text: string, row: number, a = 1) => {
      ctx.fillStyle = css(ink, a);
      ctx.fillText(text, left, top + row * step);
    };
    if (mode === "prompt") {
      wrap(greeting).forEach((l, i) => put(l, i));
      const row = wrap(greeting).length + 1;
      put(">", row);
      if (blink) ctx.fillRect(left + 42, top + row * step - 19, 22, 38);
    } else if (mode === "reading" && inside !== null) {
      put(`LOAD "${disks[inside].label.toUpperCase().slice(0, 20)}"`, 0);
      put("Reading disk", 2, 0.75);
      const cells = 22, w = (768 - left * 2) / cells;
      for (let i = 0; i < cells; i++) {
        ctx.fillStyle = css(ink, i / cells < progress ? 1 : 0.16);
        ctx.fillRect(left + i * w, top + 3 * step - 14, w - 5, 28);
      }
    } else if (inside !== null) {
      ctx.fillRect(left - 14, top - 26, 768 - left * 2 + 28, 50);
      ctx.fillStyle = "#08090a";
      ctx.fillText(disks[inside].label.toUpperCase().slice(0, COLUMNS), left, top - 1);
      let count = Math.floor(typed), end = 0;
      const shown: string[] = [];
      for (const l of lines) {
        if (count < 0) break;
        shown.push(l.slice(0, count));
        end = Math.min(count, l.length);
        count -= l.length + 1;
      }
      const from = Math.max(0, shown.length - (ROWS - 2));
      shown.slice(from).forEach((l, i) => put(l, i + 1.6));
      if (blink) ctx.fillRect(left + end * ((768 - left * 2) / COLUMNS) + 4, top + (shown.length - from + 0.6) * step - 19, 22, 38);
    }
  });
  const screen = { on: 1, noise: 0.02, tear: 0, lines: 210 };
  m.add(tubeFace(2.34, 1.78, 0.1, 0.1), { picture, glow: 1.5, screen, rough: 0.07 }, { on: face, at: [0, 0.48, 0.005] });

  // Keyboard, on its curly lead.
  const board = m.joint([PC_X, 0.13, 1.98], undefined, [0.07, 0, 0]);
  m.add(box(3.2, 0.2, 1.16, 0.06, 0.08), shell, { on: board });
  const cap = box(0.215, 0.13, 0.205, 0.03);
  const keys = Array.from({ length: 48 }, (_, i) => {
    const r = Math.floor(i / 12), c = i % 12, tinted = (r === 0 && c === 0) || (r === 1 && c === 11);
    return { down: 0, part: m.add(cap, { color: tinted ? (k) => k.accent : c === 0 || c === 11 ? blend(paint.putty, [0, 0, 0], 0.32) : paint.cream, rough: 0.5 }, { on: board, at: [(c - 5.5) * 0.245, 0.15, (r - 1.9) * 0.235] }) };
  });
  m.add(box(1.5, 0.12, 0.2, 0.03), { color: paint.cream, rough: 0.5 }, { on: board, at: [0, 0.14, 0.49] });
  m.add(tube(Array.from({ length: 180 }, (_, i): V3 => {
    const t = i / 179, a = t * 60, r = 0.055 * Math.min(1, t * 12, (1 - t) * 12);
    return [PC_X - 1.62 - Math.sin(t * Math.PI) * 0.45 + Math.cos(a) * r, 0.09 + Math.sin(a) * r, 1.8 - t * 1.75];
  }), 0.02, 6), { color: blend(paint.putty, [0, 0, 0], 0.3), rough: 0.5 });

  // Disks in a stepped rack.
  const rack = m.joint([2.35, 0, 0.35], undefined, [0, -0.22, 0]);
  const count = disks.length, SIZE = 1.18, RISE = Math.min(0.56, 2.2 / count), BACK = 0.3;
  for (let i = 0; i < count; i++) {
    const high = 0.16 + i * RISE;
    m.add(box(1.5, high, BACK - 0.015, 0.02), { color: paint.walnut, finish: "wood", rough: 0.4, coat: 0.6 }, { on: rack, at: [0, high / 2, 0.75 - i * BACK] });
  }
  const tones = (i: number): Rgb => [m.colors.accent, [0.16, 0.5, 0.52] as Rgb, paint.amber as Rgb, [0.28, 0.3, 0.6] as Rgb, paint.ink][i % 5];
  const slotWorld: V3 = [PC_X + 0.6, 1.08, 1.02];
  const items = disks.map((d, i) => {
    const home: V3 = [0, 0.18 + i * RISE + SIZE / 2 - 0.07, 0.75 - i * BACK + 0.03];
    const j = m.joint(home, rack, [-0.12, 0, 0]);
    const tone = (): Rgb => tones(i);
    m.add(extrude(rect(SIZE, SIZE, 0.04), 0.07, 0.015), { color: tone, rough: 0.45, coat: 0.25, spot: `disk-${i}` }, { on: j });
    const label = m.picture(512, 288, (ctx) => {
      ctx.fillStyle = css(paint.paper);
      ctx.fillRect(0, 0, 512, 288);
      ctx.fillStyle = css(tone());
      ctx.fillRect(0, 0, 512, 34);
      ctx.fillStyle = css(paint.ink);
      ctx.textBaseline = "middle";
      let size = 78;
      do ctx.font = `600 ${(size -= 3)}px ${m.fonts.display}`;
      while (ctx.measureText(d.label).width > 440);
      ctx.fillText(d.label, 34, 112);
      ctx.fillStyle = css(paint.ink, 0.18);
      for (const y of [184, 232]) ctx.fillRect(34, y, 444, 4);
    });
    m.add(card(rect(0.96, 0.54, 0.03)), { picture: label, rough: 0.75 }, { on: j, at: [0, 0.27, 0.0365] });
    m.add(box(0.62, 0.38, 0.082, 0.01), { color: paint.steel, metal: 1, rough: 0.28, finish: "brushed" }, { on: j, at: [0, -0.4, 0] });
    m.add(card(rect(0.14, 0.26, 0.01, 0.14, 0)), { color: tone, rough: 0.6 }, { on: j, at: [0, -0.4, 0.0425] });
    // What shows above the disk in front.
    const seen = i ? RISE : SIZE;
    m.spot(`disk-${i}`, rack, [SIZE, seen, 0.07], [0, home[1] + SIZE / 2 - seen / 2, home[2]]);
    return { j, home, t: 0, goal: 0 };
  });

  /** The slot, as seen from the rack. */
  const toRack = ([x, y, z]: V3): V3 => {
    const [dx, dz] = [x - rack.at[0], z - rack.at[2]], a = rack.turn[1];
    return [dx * Math.cos(a) - dz * Math.sin(a), y, dx * Math.sin(a) + dz * Math.cos(a)];
  };
  const slot = toRack(slotWorld);
  let wanted: number | null = null, clock = 0;
  const begin = () => {
    lines = wrap(disks[inside!].text);
    typed = 0;
    progress = 0;
    mode = "reading";
  };
  rig.current = {
    load(next) {
      wanted = next;
      if (m.still) {
        inside = next;
        items.forEach((it, i) => (it.t = it.goal = i === next ? 1 : 0));
        if (next === null) mode = "prompt";
        else {
          begin();
          mode = "text";
          typed = 1e4;
          read(next);
        }
        picture.draw();
      } else if (inside !== null && inside !== next) {
        items[inside].goal = 0;
        if (sound) clack(600, 0.12, 0.5);
      }
      m.wake();
    },
  };
  return (dt) => {
    clock += dt;
    let busy = false;
    // One disk at a time: the last one has to be out of the way first.
    if (!m.still && wanted !== null && wanted !== inside && items.every((it, i) => i === wanted || it.t < 0.55)) items[wanted].goal = 1;
    items.forEach((it, i) => {
      if (it.t === it.goal) return;
      busy = true;
      const was = it.t;
      it.t = it.goal > it.t ? Math.min(1, it.t + dt / 1.25) : Math.max(0, it.t - dt / 1.05);
      if (was < 1 && it.t === 1) {
        inside = i;
        begin();
        if (sound) clack(320, 0.14, 0.6);
      }
      if (was === 1 && it.t < 1) {
        inside = null;
        mode = "prompt";
        picture.draw();
      }
    });
    items.forEach((it, i) => {
      // First a lift and a turn through the air, then the slide into the slot.
      const fly = clamp(it.t / 0.68), push = clamp((it.t - 0.72) / 0.28), e = fly * fly * (3 - 2 * fly), p = push * push * (3 - 2 * push);
      const at = [0, 1, 2].map((k) => it.home[k] + (slot[k] + (k === 2 ? 1.25 - p * 1.4 : 0) - it.home[k]) * e) as V3;
      at[0] += Math.sin(rack.turn[1]) * 1.25 * e * (1 - p) * -1;
      at[1] += Math.sin(fly * Math.PI) * 0.95;
      at[2] += Math.sin(fly * Math.PI) * 0.9;
      it.j.at = at;
      it.j.turn = [-0.12 + (-Math.PI / 2 + 0.12) * e, (Math.PI - rack.turn[1]) * e, 0];
      it.j.hidden = it.t === 1 && i === inside;
    });
    const beat = m.still ? true : clock % 1 < 0.55;
    if (mode === "reading") {
      busy = true;
      const before = progress;
      progress = Math.min(1, progress + dt * (0.55 + 0.9 * Math.abs(Math.sin(clock * 7))));
      if (sound && Math.floor(before * 11) !== Math.floor(progress * 11)) clack(260 + Math.random() * 200, 0.06, 0.25);
      if (progress === 1) {
        mode = "text";
        read(inside!);
      }
      picture.draw();
    } else if (mode === "text") {
      const total = lines.join("\n").length;
      if (typed < total) {
        const before = Math.floor(typed);
        typed = Math.min(total, typed + dt * 85);
        if (Math.floor(typed) !== before) keys[(Math.floor(typed) * 29) % keys.length].down = 1;
        busy = true;
        picture.draw();
      }
    }
    if (beat !== blink) {
      blink = beat;
      picture.draw();
    }
    for (const k of keys) {
      if (!k.down) continue;
      k.down = m.ease(k.down, 0, 15, dt);
      k.part.at[1] = 0.15 - k.down * 0.05;
      busy = true;
    }
    light.look.glow = mode === "reading" && Math.sin(clock * 40) > -0.3 ? 1 : inside !== null ? 0.35 : 0;
    light.look.color = mode === "reading" ? (paint.amber as Rgb) : (paint.green as Rgb);
    screen.tear = mode === "reading" ? 0.06 : 0;
    m.lamps[0] = { at: [PC_X, 2.5, 1.7], color: phosphor(), power: mode === "text" ? 0.6 : 0.4 };
    // The cursor keeps blinking, so it stays awake.
    return busy || !m.still;
  };
};

export function FloppyComputer({ disks, model = "Studio 85", greeting = "READY.\nPick a disk to load its file.", linkLabel = "Open", sound = false, onLoad, className }: FloppyComputerProps) {
  const [picked, setPicked] = React.useState<number | null>(null);
  const [loaded, setLoaded] = React.useState<number | null>(null);
  const rig = React.useRef<Rig | null>(null);
  const heard = React.useRef<(disk: number) => void>(() => {});
  const list = useSame(disks);
  const setup = React.useCallback<MachineSetup>((m) => build(list, model, greeting, sound, rig, (d) => heard.current(d))(m), [list, model, greeting, sound]);
  React.useEffect(() => {
    heard.current = (d) => {
      setLoaded(d);
      onLoad?.(d);
    };
  });
  const pick = (disk: number | null) => {
    setPicked(disk);
    setLoaded(null);
    rig.current?.load(disk);
  };
  const now = loaded === null ? null : disks[loaded];
  const pill = "inline-flex min-h-10 cursor-pointer items-center rounded-control px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <div className={cn("mx-auto flex w-full max-w-3xl flex-col items-center gap-3", className)}>
      <Machine label="Computer" setup={setup} view={VIEW} pausable className="aspect-[76/53] w-full">
        {disks.map((d, i) => (
          <Spot key={d.label} name={`disk-${i}`} label={`Load ${d.label}`} aria-pressed={picked === i} onClick={() => pick(picked === i ? null : i)} />
        ))}
      </Machine>
      {/* The same words as the screen, for screen readers. */}
      <div aria-live="polite" className="sr-only">{now && `${now.label}. ${now.text}`}</div>
      <div className="flex min-h-10 flex-wrap items-center justify-center gap-2">
        {picked === null && <p className="text-sm text-muted">Pick a disk from the rack.</p>}
        {now?.href && (
          <a href={now.href} className={cn(pill, "bg-primary text-primary-foreground hover:opacity-90")}>
            {linkLabel} {now.label}
          </a>
        )}
        {picked !== null && (
          <button type="button" onClick={() => pick(null)} className={cn(pill, "border border-border text-foreground hover:bg-surface-2")}>
            Eject
          </button>
        )}
      </div>
    </div>
  );
}
