"use client";
/**
 * StringSlider: a slider strung like a guitar. Drag the bead along to set the value, pull it up or
 * down to stretch the string, let go and it rings. Brushing across the string strums it, and `sound`
 * lets you hear it, with a pitch that follows the value.
 *
 * Use when: a setting deserves a playful control, like volume, pitch, speed, tempo or mood.
 *
 * Usage:
 * ```tsx
 * <StringSlider label="Tempo" min={60} max={180} defaultValue={110} format={(v) => `${v} BPM`} onValueChange={setTempo} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, damp } from "@/lib/motion";

/** Points along the string, the space beside it for the pegs, and how far it can be pulled. */
const POINTS = 96;
const PEG = 16;
const REACH = 38;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type StringSliderProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Turns the number into the text beside the label, like "110 BPM". */
  format?: (value: number) => string;
  /** Plays a plucked note, higher as the value rises. Off by default: turn it on from a control people can see. */
  sound?: boolean;
  /** Field name, to send the value with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

let audio: AudioContext | null = null;

/** A plucked string: a burst of noise going round a short delay that loses a little treble each time. */
function pluckNote(pitch: number, loudness: number) {
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const rate = audio.sampleRate;
  const length = Math.round(rate / pitch);
  const buffer = audio.createBuffer(1, Math.round(rate * 1.4), rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = i < length ? Math.random() * 2 - 1 : (data[i - length] + (data[i - length - 1] ?? 0)) * 0.498;
  const source = new AudioBufferSourceNode(audio, { buffer });
  const gain = new GainNode(audio, { gain: 0.22 * loudness });
  gain.gain.setTargetAtTime(0, audio.currentTime + 0.7, 0.2);
  source.connect(gain).connect(audio.destination);
  source.start();
}

export function StringSlider({
  label,
  value,
  defaultValue = 50,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  format = String,
  sound = false,
  name,
  disabled,
  className,
}: StringSliderProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultValue);
  const current = clamp(value ?? inner, min, max);
  const at = (current - min) / (max - min || 1);

  const box = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const bead = React.useRef<HTMLDivElement>(null);
  const live = React.useRef({ at, sound });
  React.useEffect(() => {
    live.current = { at, sound };
  });

  const string = React.useRef<{ wake: () => void; pull: (y: number) => void; letGo: () => void; strum: (x: number, power: number) => void } | null>(null);

  React.useEffect(() => {
    const el = box.current!;
    const ctx = canvas.current!.getContext("2d")!;
    const y = new Float32Array(POINTS);
    const v = new Float32Array(POINTS);
    let place = live.current.at;
    let pulled: number | null = null;
    let ring = 0;
    let colors: { on: string; off: string; peg: string } | null = null;

    const readColors = () => {
      const css = getComputedStyle(el);
      colors = { on: css.getPropertyValue("--on"), off: css.getPropertyValue("--off"), peg: css.getPropertyValue("--peg") };
    };

    /** Where the bead is, as a position in the list of points. */
    const spot = () => 1 + clamp(place) * (POINTS - 3);

    const step = (dt: number) => {
      const goal = live.current.at;
      place = calm() ? goal : damp(place, goal, 26, dt);
      if (Math.abs(place - goal) < 0.0005) place = goal;
      const s = spot();
      if (pulled !== null) {
        // Held: the string is two straight lines meeting at the bead.
        for (let i = 0; i < POINTS; i++) {
          const line = pulled * (i < s ? i / s : (POINTS - 1 - i) / (POINTS - 1 - s));
          y[i] += (line - y[i]) * (1 - Math.exp(-dt * 60));
          v[i] = 0;
        }
        ring = 1;
      } else {
        // Let go: the wave equation, in small steps so it stays stable.
        const passes = Math.max(1, Math.round(dt * 960));
        for (let pass = 0; pass < passes; pass++) {
          for (let i = 1; i < POINTS - 1; i++) v[i] = (v[i] + (y[i - 1] + y[i + 1] - 2 * y[i]) * 0.42) * 0.9962;
          for (let i = 1; i < POINTS - 1; i++) y[i] += v[i];
        }
        ring = 0;
        for (let i = 0; i < POINTS; i++) ring = Math.max(ring, Math.abs(y[i]) + Math.abs(v[i]));
        if (ring < 0.12) {
          y.fill(0);
          v.fill(0);
          ring = 0;
        }
      }
      draw();
      return ring > 0 || place !== goal;
    };

    const draw = () => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      if (!w) return;
      if (!colors) readColors();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const c = canvas.current!;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) Object.assign(c, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const mid = h / 2;
      const px = (i: number) => PEG + (i / (POINTS - 1)) * (w - PEG * 2);
      const s = spot();
      const under = Math.floor(s);
      const beadY = mid + y[under] + (y[under + 1] - y[under]) * (s - under);
      const beadX = px(s);

      const line = (flip: number, from: number, to: number) => {
        ctx.beginPath();
        if (from === 0) ctx.moveTo(px(0), mid);
        else ctx.moveTo(beadX, mid + (beadY - mid) * flip);
        for (let i = Math.max(1, Math.ceil(from)); i <= Math.min(to, POINTS - 1); i++) ctx.lineTo(px(i), mid + y[i] * flip);
        if (to < POINTS - 1) ctx.lineTo(beadX, mid + (beadY - mid) * flip);
        ctx.stroke();
      };
      const both = (flip: number, width: number, alpha: number) => {
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        ctx.strokeStyle = colors!.off;
        line(flip, s, POINTS - 1);
        ctx.strokeStyle = colors!.on;
        ctx.lineWidth = width * 1.5;
        line(flip, 0, s);
      };
      ctx.lineCap = ctx.lineJoin = "round";
      // A ringing string is a blur between its two extremes.
      if (pulled === null && ring > 0.4) for (const [flip, alpha] of [[-1, 0.1], [-0.6, 0.14], [-0.2, 0.18], [0.3, 0.2], [0.7, 0.24]]) both(flip, 2, alpha);
      both(1, 2, 1);
      ctx.globalAlpha = 1;

      for (const x of [px(0), px(POINTS - 1)]) {
        const metal = ctx.createRadialGradient(x - 2, mid - 3, 1, x, mid, 9);
        metal.addColorStop(0, "#ffffff");
        metal.addColorStop(0.45, "#b9bac4");
        metal.addColorStop(1, "#63646f");
        ctx.fillStyle = metal;
        ctx.beginPath();
        ctx.arc(x, mid, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors!.peg;
        ctx.beginPath();
        ctx.arc(x, mid, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      const lean = clamp(v[under] * 1.5, -16, 16);
      bead.current!.style.transform = `translate(${beadX}px, ${beadY}px) rotate(${lean}deg)`;
    };

    const loop = createLoop(step);
    string.current = {
      wake: () => loop.start(),
      pull(to) {
        pulled = calm() ? null : REACH * Math.tanh(to / REACH);
        loop.start();
      },
      letGo() {
        if (pulled === null) return;
        const power = Math.abs(pulled) / REACH;
        pulled = null;
        if (power > 0.12 && live.current.sound) pluckNote(130 * 2 ** (live.current.at * 2), clamp(power * 1.3, 0.25, 1));
        loop.start();
      },
      strum(x, power) {
        if (calm()) return;
        const i = 1 + Math.round(clamp((x - PEG) / (el.clientWidth - PEG * 2)) * (POINTS - 3));
        for (let j = 1; j < POINTS - 1; j++) v[j] += power * Math.exp(-(((j - i) / 5) ** 2));
        if (live.current.sound && audio) pluckNote(130 * 2 ** (live.current.at * 2), clamp(Math.abs(power) / 9, 0.12, 0.5));
        loop.start();
      },
    };
    draw();
    const sized = new ResizeObserver(draw);
    sized.observe(el);
    const themed = new MutationObserver(() => {
      readColors();
      draw();
    });
    for (const node of [document.documentElement, el.closest("[data-theme]")])
      if (node) themed.observe(node, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    return () => {
      loop.stop();
      sized.disconnect();
      themed.disconnect();
    };
  }, []);
  React.useEffect(() => string.current?.wake(), [at]);

  const touch = React.useRef<{ id: number; y: number } | null>(null);
  const before = React.useRef<{ y: number; at: number } | null>(null);
  const release = () => {
    if (!touch.current) return;
    touch.current = null;
    string.current?.letGo();
  };

  return (
    <div className={cn("w-full text-foreground", disabled && "opacity-50", className)}>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="min-w-0 text-sm font-medium">
          {label}
        </label>
        <output htmlFor={id} className="shrink-0 text-sm text-muted tabular-nums">
          {format(current)}
        </output>
      </div>
      <div
        ref={box}
        className="relative h-24 [--off:color-mix(in_oklab,var(--foreground)_38%,transparent)] [--on:var(--accent)] [--peg:#3a3b44]"
        onPointerMove={(e) => {
          const edge = e.currentTarget.getBoundingClientRect();
          const y = e.clientY - edge.top - edge.height / 2;
          if (touch.current?.id === e.pointerId) string.current?.pull(e.clientY - touch.current.y);
          else if (!disabled && before.current && Math.sign(before.current.y) !== Math.sign(y) && e.pointerType === "mouse") {
            const speed = (y - before.current.y) / Math.max(4, e.timeStamp - before.current.at);
            string.current?.strum(e.clientX - edge.left, clamp(speed * 5, -9, 9));
          }
          before.current = { y, at: e.timeStamp };
        }}
        onPointerLeave={() => (before.current = null)}
      >
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <input
          id={id}
          name={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={current}
          disabled={disabled}
          aria-valuetext={format(current)}
          onChange={(e) => {
            const next = Number(e.target.value);
            setInner(next);
            onValueChange?.(next);
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || disabled) return;
            touch.current = { id: e.pointerId, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          className="absolute inset-x-1 top-1/2 m-0 h-12 w-[calc(100%-0.5rem)] -translate-y-1/2 cursor-grab touch-none appearance-none rounded-pill bg-transparent active:cursor-grabbing disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-transparent"
        />
        <div ref={bead} aria-hidden className="pointer-events-none absolute top-0 left-0">
          <div className="absolute -top-3.5 -left-3.5 size-7 rounded-full bg-accent bg-[radial-gradient(circle_at_34%_26%,rgb(255_255_255/0.95),rgb(255_255_255/0.25)_22%,transparent_46%),radial-gradient(circle_at_60%_80%,rgb(0_0_0/0.38),transparent_62%)] shadow-[0_5px_12px_-3px_rgb(0_0_0/0.5),0_0_0_1px_rgb(0_0_0/0.12)]" />
        </div>
      </div>
    </div>
  );
}
