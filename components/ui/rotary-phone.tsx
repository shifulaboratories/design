"use client";
/**
 * RotaryPhone: a desk phone whose dial you turn with a finger to call your number.
 *
 * Use when: a contact section should get people to call, and a plain phone number is too easy to skip.
 *
 * Usage:
 * ```tsx
 * <RotaryPhone number="+1 555 014 2230" display="014 2230" />
 * ```
 */
import * as React from "react";
import {
  Machine, Spot, box, card, circle, clack, css, ding, drum, extrude, lathe, paint, rounded, tube, useTurn,
  type MachineSetup, type MachineView, type V2, type V3,
} from "@/lib/machine";
import { clamp } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type RotaryPhoneProps = {
  /** The full number the call goes to. */
  number: string;
  /** The part people dial, as shown on the card. Defaults to the whole number. */
  display?: string;
  /** Text on the call button once it is dialled. */
  callLabel?: string;
  /** Ticks while the dial runs back. */
  sound?: boolean;
  /** Called when the number has been dialled. */
  onConnect?: () => void;
  className?: string;
};

type Rig = {
  dial: (digit: number) => void;
  hold: (digit: number) => void;
  turn: (by: number) => void;
  drop: () => void;
  lift: (up: boolean) => void;
  shake: () => void;
};

const VIEW: MachineView = { target: [-0.15, 1.1, 0], size: [6, 4.5], yaw: 0.3, pitch: 0.42, lens: 24 };
const TILT = -0.943;
const WHEEL = 1.02, HOLES = 0.76;
/** 1 sits nearest the stop, 0 furthest, going round against the clock. */
const angleOf = (digit: number) => ((50 + ((digit + 9) % 10) * 28) * Math.PI) / 180;
const STOP = (-31 * Math.PI) / 180;
const travel = (digit: number) => angleOf(digit) - STOP;

const build = (display: string, sound: boolean, rig: React.RefObject<Rig | null>, done: (digit: number) => void): MachineSetup => (m) => {
  const shell = { color: (c: { accent: V3 }) => c.accent, rough: 0.3, coat: 0.9 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.14 } as const;
  const phone = m.joint();
  // The body is its side view, pushed out sideways.
  const side = rounded([[1.68, 0.02], [1.6, 0.6, 0.24], [-0.3, 1.98, 0.5], [-1.3, 1.98, 0.4], [-1.6, 0.02]], 0.24, { steps: 10 });
  m.add(extrude(side, 3.3, 0.22, [], 7), shell, { on: phone, turn: [0, -Math.PI / 2, 0] });
  m.add(box(2.8, 0.1, 2.7, 0.03), { color: paint.rubber, rough: 0.8 }, { on: phone, at: [0, 0.05, 0.03] });

  const face = m.joint([0, 1.25, 0.76], phone, [TILT, 0, 0]);
  m.add(lathe(rounded([[0, -0.12], [1.2, -0.12], [1.16, 0.06], [1.08, 0.06], [1.05, 0.0], [0, 0.0]], 0.03, { open: true }), { sides: 72 }), chrome, { on: face, turn: [Math.PI / 2, 0, 0] });
  const plate = m.picture(1024, 1024, (ctx) => {
    ctx.translate(512, 512);
    ctx.scale(512 / 1.04, 512 / 1.04);
    ctx.fillStyle = css(paint.cream);
    ctx.beginPath();
    ctx.arc(0, 0, 1.04, 0, 7);
    ctx.fill();
    ctx.fillStyle = css(paint.ink);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 0.19px ${m.fonts.sans}`;
    for (let d = 0; d < 10; d++) {
      const a = angleOf(d);
      ctx.fillText(String(d), Math.cos(a) * HOLES, -Math.sin(a) * HOLES + 0.01);
    }
  });
  m.add(card(circle(1.04, 0, 0, 72)), { picture: plate, rough: 0.35, coat: 0.6 }, { on: face, at: [0, 0, 0.012] });
  const wheel = m.joint([0, 0, 0.09], face);
  const holes = Array.from({ length: 10 }, (_, d) => circle(0.152, Math.cos(angleOf(d)) * HOLES, Math.sin(angleOf(d)) * HOLES, 28));
  m.add(extrude(circle(WHEEL, 0, 0, 90), 0.07, 0.022, holes), { color: paint.steel, metal: 1, rough: 0.26, finish: "brushed", finishScale: 0.6 }, { on: wheel });
  m.add(drum(0.47, 0.08, 0.025), chrome, { on: wheel, at: [0, 0, 0.05], turn: [Math.PI / 2, 0, 0] });
  const label = m.picture(320, 320, (ctx, c) => {
    ctx.fillStyle = css(paint.paper);
    ctx.fillRect(0, 0, 320, 320);
    ctx.fillStyle = css(paint.ink);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = display.split(" "), half = Math.ceil(words.length / 2);
    const lines = display.length > 9 ? [words.slice(0, half).join(" "), words.slice(half).join(" ")] : [display];
    let size = 60;
    do ctx.font = `600 ${--size}px ${m.fonts.mono}`;
    while (Math.max(...lines.map((l) => ctx.measureText(l).width)) > 248);
    lines.forEach((l, i) => ctx.fillText(l, 160, 168 + (i - (lines.length - 1) / 2) * size * 1.25));
    ctx.fillStyle = css(c.accent);
    ctx.fillRect(130, 76, 60, 10);
  });
  // The card stays level while the wheel goes round.
  m.add(card(circle(0.4, 0, 0, 48)), { picture: label, rough: 0.6, coat: 0.7 }, { on: face, at: [0, 0, 0.186] });
  m.add(tube([[Math.cos(STOP) * 1.12, Math.sin(STOP) * 1.12, 0.05], [Math.cos(STOP) * 1.08, Math.sin(STOP) * 1.08, 0.17], [Math.cos(STOP) * 0.72, Math.sin(STOP) * 0.72, 0.17], [Math.cos(STOP) * 0.62, Math.sin(STOP) * 0.62, 0.15]], 0.035), chrome, { on: face });
  for (let d = 0; d < 10; d++) m.spot(`digit-${d}`, face, [0.3, 0.3, 0.02], [Math.cos(angleOf(d)) * HOLES, Math.sin(angleOf(d)) * HOLES, 0.1]);
  m.spot("dial", face, [WHEEL * 2, WHEEL * 2, 0.01], [0, 0, 0.1]);

  // Cradle and handset.
  for (const x of [-0.72, 0.72]) for (const z of [-0.36, 0.36]) m.add(box(0.24, 0.42, 0.13, 0.06), shell, { on: phone, at: [x, 2.08, -0.8 + z] });
  for (const x of [-0.3, 0.3]) m.add(drum(0.07, 0.3, 0.03), chrome, { on: phone, at: [x, 2.02, -0.8] });
  const handset = m.joint([0, 2.4, -0.8], phone);
  const arch: V3[] = Array.from({ length: 25 }, (_, i) => {
    const t = i / 12 - 1;
    return [t * 1.42, 0.2 * (1 - t ** 4) - 0.02, 0];
  });
  m.add(tube(arch, 0.2, 20), shell, { on: handset });
  // A smooth bell: narrow where it meets the handle, wide at the ear.
  const cup: V2[] = [[0, -0.35], [0.36, -0.35], ...Array.from({ length: 25 }, (_, i): V2 => {
    const t = i / 24;
    return [0.17 + 0.28 * Math.sqrt(1 - t ** 2.4) - 0.05 * (1 - t) ** 6, -0.34 + t * 0.58];
  }), [0, 0.24]];
  for (const x of [-1.44, 1.44]) {
    m.add(lathe(cup, { crease: 60 }), shell, { on: handset, at: [x, -0.02, 0], turn: [0, 0, x * 0.09] });
    m.add(card(circle(0.34)), { color: paint.ink, finish: "holes", finishScale: 0.8 }, { on: handset, at: [x, -0.365, 0], turn: [Math.PI / 2, 0, 0] });
  }
  m.spot("handset", handset, [3.6, 0.7, 0.7]);
  // A curled cord from the handset round to the back.
  const route = (t: number): V3 => {
    const p: V3[] = [[-1.55, 2.08, -0.8], [-2.45, 1.8, -0.5], [-2.7, -0.5, 0.5], [-1.5, 0.16, -1.1]], u = 1 - t;
    return [0, 1, 2].map((k) => p[0][k] * u ** 3 + 3 * p[1][k] * u * u * t + 3 * p[2][k] * u * t * t + p[3][k] * t ** 3) as V3;
  };
  const curls = 34;
  m.add(tube(Array.from({ length: curls * 11 }, (_, i): V3 => {
    const t = i / (curls * 11 - 1), a = t * curls * Math.PI * 2, [x, y, z] = route(t);
    const [nx, ny, nz] = route(Math.min(1, t + 0.01)).map((v, k) => v - route(Math.max(0, t - 0.01))[k]);
    const l = Math.hypot(nx, ny, nz), r = 0.095 * Math.min(1, t * 14, (1 - t) * 14);
    // Two directions across the cord.
    const ax: V3 = [-ny / l, nx / l, 0], n = Math.hypot(ax[0], ax[1]) || 1;
    const bx: V3 = [(-nz / l) * (ax[1] / n), (nz / l) * (ax[0] / n), (nx * ax[1] - ny * ax[0]) / l / n];
    const c = Math.cos(a) * r, s = Math.sin(a) * r;
    return [x + (ax[0] / n) * c + bx[0] * s, Math.max(0.05, y + (ax[1] / n) * c + bx[1] * s), z + bx[2] * s];
  }), 0.032, 7), { color: (c) => (c.dark ? [0.2, 0.2, 0.21] : paint.rubber), rough: 0.45 }, { on: phone });

  let at = 0, held: number | null = null, auto: number | null = null, full = false, ticks = 0, up = 0, upGoal = 0, ring = 0;
  const release = () => {
    if (held !== null && at > travel(held) * 0.9) done(held);
    held = null;
    m.wake();
  };
  rig.current = {
    dial(digit) {
      if (m.still) return done(digit);
      auto = digit;
      full = false;
      m.wake();
    },
    hold(digit) {
      auto = null;
      held = digit;
    },
    turn(by) {
      if (held === null) return;
      at = clamp(at + by, 0, travel(held));
      m.wake();
    },
    drop: release,
    lift(next) {
      upGoal = Number(next);
      ring = next ? 1 : 0;
      m.wake();
    },
    shake() {
      ring = 1;
      m.wake();
    },
  };
  return (dt, time) => {
    if (auto !== null && !full) {
      at = Math.min(at + dt * 9.5, travel(auto));
      if (at >= travel(auto)) {
        full = true;
        done(auto);
      }
    } else if (held === null && at > 0) {
      // The governor lets it run back at one steady speed.
      at = Math.max(0, at - dt * 6.2);
      const tick = Math.floor(at / 0.49);
      if (sound && tick !== ticks) clack(2300, 0.025, 0.14);
      ticks = tick;
      if (!at) auto = null;
    }
    wheel.turn[2] = -at;
    up = m.ease(up, upGoal, 6, dt);
    ring = m.ease(ring, 0, 2.2, dt);
    // It tips up from the corded end, so the cord stays plugged in.
    handset.at = [0, 2.4 + up * 0.36, -0.8];
    handset.turn = [0, 0, up * 0.23 + (m.still ? 0 : Math.sin(time * 46) * 0.035 * ring)];
    m.look.zoom = 1 - up * 0.1;
    phone.turn[2] = m.still ? 0 : Math.sin(time * 40) * 0.006 * ring;
    return at > 0 || auto !== null || Math.abs(up - upGoal) > 0 || ring > 0;
  };
};

const digitsOf = (text: string) => text.replace(/\D/g, "");

export function RotaryPhone({ number, display = number, callLabel = "Call now", sound = false, onConnect, className }: RotaryPhoneProps) {
  const [dialled, setDialled] = React.useState("");
  const [note, setNote] = React.useState("");
  const rig = React.useRef<Rig | null>(null);
  const wanted = digitsOf(display);
  const connected = dialled === wanted;
  // How many digits "Dial it for me" still has to go.
  const queue = React.useRef<number[]>([]);
  const heard = React.useRef<(digit: number) => void>(() => {});
  const setup = React.useCallback<MachineSetup>((m) => build(display, sound, rig, (d) => heard.current(d))(m), [display, sound]);

  React.useEffect(() => {
    heard.current = (digit) => {
      const next = (connected ? "" : dialled) + digit;
      setNote("");
      if (next.length === wanted.length && next !== wanted) {
        setDialled("");
        setNote("Wrong number. Try the one on the dial.");
        rig.current?.shake();
        return;
      }
      setDialled(next);
      if (next === wanted) {
        if (sound) ding(1500, 1.2);
        rig.current?.lift(true);
        onConnect?.();
      }
    };
  });
  // Each digit waits for the wheel to come home.
  React.useEffect(() => {
    if (!queue.current.length) return;
    const last = Number(dialled.at(-1) ?? 1);
    const wait = dialled ? (travel(last) / 6.2) * 1000 + 90 : 0;
    const timer = setTimeout(() => rig.current?.dial(queue.current.shift()!), wait);
    return () => clearTimeout(timer);
  }, [dialled]);

  const clear = () => {
    queue.current = [];
    setDialled("");
    setNote("");
    rig.current?.lift(false);
  };
  const press = (digit: number) => {
    queue.current = [];
    if (connected) rig.current?.lift(false);
    rig.current?.dial(digit);
  };

  // What has been dialled so far fills in the number.
  let left = dialled.length;
  const shown = [...display].map((char, i) => {
    const on = /\d/.test(char) ? left-- > 0 : left > 0;
    return <span key={i} className={cn("transition-colors duration-200 motion-reduce:transition-none", on ? "text-foreground" : "text-muted")}>{char}</span>;
  });
  const pill = "inline-flex min-h-10 cursor-pointer items-center rounded-control px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <div className={cn("mx-auto flex w-full max-w-2xl flex-col items-center gap-4", className)}>
      <Machine label="Rotary phone" setup={setup} view={VIEW} className="aspect-[4/3] w-full">
        <span data-spot="dial" aria-hidden className="pointer-events-none absolute" />
        {Array.from({ length: 10 }, (_, i) => (i + 1) % 10).map((d) => (
          <Digit key={d} digit={d} rig={rig} onPress={press} onTake={() => (queue.current = [])} />
        ))}
      </Machine>
      <p className="font-mono text-2xl font-medium tabular-nums">
        <span className="sr-only">{display}</span>
        <span aria-hidden>{shown}</span>
      </p>
      <p aria-live="polite" className="sr-only">{connected ? `Dialled ${display}` : note || (dialled && `Dialled ${[...dialled].join(" ")}`)}</p>
      <div className="flex min-h-10 flex-wrap items-center justify-center gap-2">
        {connected ? (
          <a href={`tel:${number.replace(/[^\d+]/g, "")}`} className={cn(pill, "bg-primary text-primary-foreground hover:opacity-90")}>{callLabel}</a>
        ) : (
          <button
            type="button"
            className={cn(pill, "bg-primary text-primary-foreground hover:opacity-90")}
            onClick={() => {
              clear();
              const all = [...wanted].map(Number);
              // Clearing old digits starts the queue by itself, see the effect above.
              if (!dialled) rig.current?.dial(all.shift()!);
              queue.current = all;
            }}
          >
            Dial it for me
          </button>
        )}
        {dialled && (
          <button type="button" onClick={clear} className={cn(pill, "border border-border text-foreground hover:bg-surface-2")}>
            {connected ? "Hang up" : "Clear"}
          </button>
        )}
      </div>
      {note && <p aria-hidden className="text-sm text-muted">{note}</p>}
    </div>
  );
}

function Digit({ digit, rig, onPress, onTake }: { digit: number; rig: React.RefObject<Rig | null>; onPress: (digit: number) => void; onTake: () => void }) {
  const turn = useTurn((by) => rig.current?.turn(by), {
    center: "[data-spot=dial]",
    onStart: () => {
      onTake();
      rig.current?.hold(digit);
    },
    onEnd: () => rig.current?.drop(),
  });
  return <Spot name={`digit-${digit}`} label={`Dial ${digit}`} className="cursor-grab rounded-full active:cursor-grabbing" onClick={() => onPress(digit)} {...turn} />;
}
