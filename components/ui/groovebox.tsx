"use client";
/**
 * Groovebox: a pocket drum machine that really plays. 32 lit pads, four knobs, a live scope and sounds made in the browser.
 *
 * Use when: a music, audio or creative brand wants visitors to make something in the first ten seconds.
 *
 * Usage:
 * ```tsx
 * <Groovebox tempo={104} pattern={["x...x...", "..x...x.", "x.x.x.x.", "x..x..x."]} />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Knob, Machine, Spot, blend, box, card, circle, css, drum, extrude, paint, rect, sound as audioContext,
  type MachineColors, type MachineSetup, type MachineView, type Rgb, type V3,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type GrooveboxProps = {
  /** Beats per minute to start at, 60 to 180. */
  tempo?: number;
  /** Four lines for kick, snare, hat and notes. "x" is on and anything else is off, eight per line. */
  pattern?: string[];
  /** Printed on the case. */
  name?: string;
  /** Called with the four lines when a pad changes. */
  onChange?: (pattern: string[]) => void;
  className?: string;
};

type Settings = { tempo: number; tone: number; pitch: number; echo: number };
type Rig = { pad: (row: number, col: number) => void; set: (s: Settings) => void; play: (on: boolean) => void };

const VOICES = ["Kick", "Snare", "Hat", "Notes"];
const STEPS = 8;
const DEFAULT = ["x..x.x..", "..x...x.", "x.xxx.xx", "x..x..x."];
const VIEW: MachineView = { target: [0, 0.8, 0.1], size: [6.5, 4.6], yaw: -0.24, pitch: 0.72, lens: 24 };
/** A minor pentatonic, so any pattern sounds right. */
const NOTES = [57, 60, 64, 67, 69, 67, 64, 62];
const KNOBS = ["tempo", "tone", "pitch", "echo"] as const;

/** Plays the four voices straight from the browser's own sound engine. */
function createVoices() {
  const ctx = audioContext();
  const out = new GainNode(ctx, { gain: 0.7 }), tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 9000, Q: 1.5 });
  const delay = new DelayNode(ctx, { delayTime: 0.28, maxDelayTime: 1 }), feed = new GainNode(ctx, { gain: 0.3 }), wet = new GainNode(ctx, { gain: 0.25 });
  const scope = new AnalyserNode(ctx, { fftSize: 1024 });
  tone.connect(out);
  tone.connect(delay).connect(feed).connect(delay);
  delay.connect(wet).connect(out);
  out.connect(new DynamicsCompressorNode(ctx, { threshold: -14 })).connect(scope).connect(ctx.destination);
  const hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const fade = (at: number, level: number, seconds: number) => {
    const g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0005, at + seconds);
    g.connect(tone);
    return g;
  };
  const wave = (type: OscillatorType, from: number, to: number, at: number, level: number, seconds: number) => {
    const o = new OscillatorNode(ctx, { type, frequency: from });
    o.frequency.setValueAtTime(from, at);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + 0.08);
    o.connect(fade(at, level, seconds));
    o.start(at);
    o.stop(at + seconds);
  };
  const noise = (at: number, above: number, level: number, seconds: number) => {
    const n = new AudioBufferSourceNode(ctx, { buffer: hiss });
    n.connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: above })).connect(fade(at, level, seconds));
    n.start(at);
    n.stop(at + seconds);
  };
  return {
    ctx,
    scope,
    hit(row: number, col: number, at: number, pitch: number) {
      if (row === 0) wave("sine", 150, 46, at, 1, 0.34);
      else if (row === 1) {
        noise(at, 1400, 0.5, 0.17);
        wave("triangle", 220, 170, at, 0.4, 0.12);
      } else if (row === 2) noise(at, 7500, 0.28, 0.05);
      else {
        const f = 440 * 2 ** ((NOTES[col] - 69 + pitch) / 12);
        wave("square", f, f, at, 0.13, 0.32);
        wave("sawtooth", f / 2, f / 2, at, 0.14, 0.26);
      }
    },
    set({ tone: t, echo, tempo }: Settings) {
      tone.frequency.setTargetAtTime(300 * 2 ** (t * 5.4), ctx.currentTime, 0.02);
      wet.gain.setTargetAtTime(echo * 0.6, ctx.currentTime, 0.02);
      feed.gain.setTargetAtTime(echo * 0.65, ctx.currentTime, 0.02);
      delay.delayTime.setTargetAtTime(45 / tempo, ctx.currentTime, 0.05);
    },
    dispose: () => out.disconnect(),
  };
}

const voiceColor = (row: number, c: MachineColors): Rgb => [c.accent, paint.amber as Rgb, paint.green as Rgb, [0.35, 0.72, 1] as Rgb][row];

const build = (start: string[], settings: Settings, name: string, rig: React.RefObject<Rig | null>): MachineSetup => (m) => {
  // Everything is laid out on a flat face, then tipped back on its stand.
  const unit = m.joint([0, 0.8, 0], undefined, [-1.32, 0, 0]);
  m.add(extrude(rect(5.5, 3.7, 0.3), 0.56, 0.12, [], 6), { color: paint.putty, rough: 0.5, finish: "grain", finishScale: 0.7 }, { on: unit });
  m.add(extrude(rect(5.24, 3.44, 0.2), 0.05, 0.02), { color: (c) => c.accent, rough: 0.4, coat: 0.3 }, { on: unit, at: [0, 0, 0.27] });
  m.add(extrude(rect(5.12, 3.32, 0.15), 0.05, 0.015), { color: paint.cream, rough: 0.45, finish: "grain", finishScale: 0.8 }, { on: unit, at: [0, 0, 0.285] });
  const face = 0.312;
  const print = m.picture(1536, 996, (ctx, c) => {
    const x = (v: number) => ((v + 2.56) / 5.12) * 1536, y = (v: number) => ((1.66 - v) / 3.32) * 996;
    ctx.fillStyle = css(paint.ink);
    ctx.textBaseline = "middle";
    ctx.font = `700 40px ${m.fonts.display}`;
    ctx.fillText(name, x(-2.38), y(-1.45));
    ctx.font = `600 31px ${m.fonts.sans}`;
    VOICES.forEach((v, r) => ctx.fillText(v, x(-2.38), y(0.42 - r * 0.52)));
    ctx.textAlign = "center";
    KNOBS.forEach((k, i) => ctx.fillText(k, x(0.56 + i * 0.56), y(0.86)));
    ctx.fillStyle = css(blend(c.accent, paint.ink, 0.1));
    ctx.fillRect(x(-2.38), y(0.73), x(2.38) - x(-2.38), 3);
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(paint.ink, 0.75);
    KNOBS.forEach((_, i) => {
      for (let t = 0; t < 11; t++) {
        const a = Math.PI * 0.75 + (t / 10) * Math.PI * 1.5, cx = x(0.56 + i * 0.56), cy = y(1.18);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 71, cy + Math.sin(a) * 71);
        ctx.lineTo(cx + Math.cos(a) * 78, cy + Math.sin(a) * 78);
        ctx.stroke();
      }
    });
  });
  m.add(card(rect(5.12, 3.32)), { picture: print, opacity: 0.99, rough: 0.6 }, { on: unit, at: [0, 0, face + 0.002] });

  // Screen.
  const wave = new Float32Array(1024);
  let voices: ReturnType<typeof createVoices> | null = null;
  let step = -1, phase = 0, playing = false, beatLight = 0;
  const now = { ...settings };
  const pattern = start.map((line) => Array.from({ length: STEPS }, (_, i) => line[i] === "x"));
  const screen = m.picture(640, 240, (ctx, c) => {
    ctx.fillStyle = "#0b0d0c";
    ctx.fillRect(0, 0, 640, 240);
    const ink = blend(c.accent, [1, 1, 1], 0.3);
    ctx.strokeStyle = css(ink, 0.16);
    ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) ctx.strokeRect(i * 80, -5, 0.1, 250);
    ctx.strokeRect(-5, 120, 650, 0.1);
    ctx.strokeStyle = css(ink);
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (voices && playing) voices.scope.getFloatTimeDomainData(wave);
    // Until the sound arrives, the line moves with the beat.
    const heard = playing && wave.some((v) => Math.abs(v) > 0.002);
    for (let i = 0; i <= 160; i++) {
      const quiet = Math.sin(i * 0.16 + step * 0.9) * (playing ? 0.25 + beatLight * 1.6 : 1) * Math.exp(-(((i - 80) / 42) ** 2)) * 0.42;
      const v = heard ? wave[i * 6] * 1.1 : quiet;
      ctx.lineTo(i * 4, 128 - clamp(v, -1, 1) * 88);
    }
    ctx.stroke();
    ctx.fillStyle = css(ink);
    ctx.font = `600 40px ${m.fonts.mono}`;
    ctx.fillText(String(Math.round(now.tempo)), 20, 46);
  });
  m.add(extrude(rect(1.86, 0.76, 0.09), 0.07, 0.025, [rect(1.7, 0.6, 0.05)]), { color: paint.ink, rough: 0.35 }, { on: unit, at: [-1.0, 1.18, face + 0.01] });
  m.add(card(rect(1.72, 0.62, 0.05)), { picture: screen, glow: 0.95, rough: 0.1, coat: 1 }, { on: unit, at: [-1.0, 1.18, face + 0.012] });

  // Play.
  const play = m.add(box(0.36, 0.36, 0.2, 0.05, 0.09), { color: paint.ink, rough: 0.4, coat: 0.5, spot: "play" }, { on: unit, at: [-2.2, 1.18, face + 0.06] });
  const mark = m.add(card([[-0.06, -0.08], [0.09, 0], [-0.06, 0.08]]), { color: paint.green, glow: 0.7 }, { on: play, at: [0, 0, 0.102] });
  m.spot("play", unit, [0.38, 0.38, 0.2], [-2.2, 1.18, face + 0.06]);

  const upright: V3 = [Math.PI / 2, 0, 0];
  const knobs = KNOBS.map((k, i) => {
    const j = m.joint([0.56 + i * 0.56, 1.18, face], unit);
    m.add(drum(0.19, 0.1, 0.03), { color: paint.ink, rough: 0.45, spot: k }, { on: j, at: [0, 0, 0.05], turn: upright });
    m.add(drum(0.15, 0.26, 0.03), { color: paint.ink, rough: 0.35, coat: 0.4, spot: k }, { on: j, at: [0, 0, 0.13], turn: upright });
    m.add(card(circle(0.118, 0, 0, 32)), { color: k === "tempo" ? (c) => c.accent : paint.steel, metal: k === "tempo" ? 0 : 1, rough: 0.3 }, { on: j, at: [0, 0, 0.262] });
    m.add(box(0.026, 0.11, 0.02, 0.005), { color: [1, 1, 1], glow: 0.4 }, { on: j, at: [0, 0.075, 0.262] });
    m.spot(k, unit, [0.44, 0.44, 0.2], [0.56 + i * 0.56, 1.18, face + 0.1]);
    return j;
  });

  const cap = box(0.42, 0.42, 0.18, 0.05, 0.08);
  const pads = VOICES.map((_, r) =>
    Array.from({ length: STEPS }, (_, c) => {
      const at: V3 = [-1.56 + c * 0.525, 0.42 - r * 0.52, face + 0.05];
      const p = m.add(cap, { rough: 0.5, coat: 0.2, spot: `pad-${r}-${c}` }, { on: unit, at: [...at] });
      m.spot(`pad-${r}-${c}`, unit, [0.44, 0.44, 0.1], at);
      return { p, z: at[2], lit: 0, press: 0 };
    }),
  );
  // Beat lights under each step.
  const dots = Array.from({ length: STEPS }, (_, c) => m.add(card(circle(0.035, 0, 0, 16)), { color: paint.red, glow: 0 }, { on: unit, at: [-1.56 + c * 0.525, -1.46, face + 0.004] }));

  let ahead = 0, due = 0, timer: ReturnType<typeof setInterval> | undefined;
  /** Sounds are booked a little early on the sound card's own clock, so a busy page can't make them stumble. */
  const schedule = () => {
    if (!voices || document.hidden) return;
    while (due < voices.ctx.currentTime + 0.12) {
      if (due < voices.ctx.currentTime - 0.2) due = voices.ctx.currentTime;
      for (let r = 0; r < 4; r++) if (pattern[r][ahead]) voices.hit(r, ahead, due, Math.round(now.pitch));
      ahead = (ahead + 1) % STEPS;
      due += 30 / now.tempo;
    }
  };
  const ready = () => {
    voices ??= createVoices();
    voices.set(now);
    return voices;
  };
  rig.current = {
    pad(r, c) {
      pattern[r][c] = !pattern[r][c];
      pads[r][c].press = 1;
      if (pattern[r][c] && !playing) ready().hit(r, c, voices!.ctx.currentTime + 0.01, Math.round(now.pitch));
      m.wake();
    },
    set(next) {
      Object.assign(now, next);
      voices?.set(now);
      screen.draw();
      m.wake();
    },
    play(on) {
      playing = on;
      clearInterval(timer);
      if (on) {
        due = ready().ctx.currentTime + 0.05;
        ahead = 0;
        step = -1;
        phase = 1;
        schedule();
        timer = setInterval(schedule, 30);
      } else step = -1;
      screen.draw();
      m.wake();
    },
  };
  return (dt) => {
    if (playing) {
      phase += (dt * now.tempo) / 30;
      while (phase >= 1) {
        phase -= 1;
        step = (step + 1) % STEPS;
        beatLight = step % 4 ? 0.5 : 1;
        for (let r = 0; r < 4; r++) if (pattern[r][step]) pads[r][step].lit = 1;
      }
      screen.draw();
    }
    let busy = playing;
    beatLight = m.ease(beatLight, 0, 6, dt);
    pads.forEach((row, r) => {
      const hue = voiceColor(r, m.colors);
      row.forEach((pad, c) => {
        pad.lit = m.ease(pad.lit, 0, 7, dt);
        pad.press = m.ease(pad.press, 0, 12, dt);
        busy ||= pad.lit > 0 || pad.press > 0;
        const on = pattern[r][c], here = c === step && !on ? 0.12 : 0;
        pad.p.look.color = on ? blend(hue, [1, 1, 1], pad.lit * 0.45) : blend(paint.rubber, hue, 0.05 + here);
        pad.p.look.glow = on ? 0.34 + pad.lit * 0.75 : here;
        pad.p.at[2] = pad.z - pad.press * 0.05 - pad.lit * 0.02;
      });
    });
    dots.forEach((d, c) => (d.look.glow = c === step ? 1 : 0));
    KNOBS.forEach((k, i) => {
      const range = { tempo: [60, 180], tone: [0, 1], pitch: [-12, 12], echo: [0, 1] }[k];
      knobs[i].turn[2] = 2.35 - ((now[k] - range[0]) / (range[1] - range[0])) * 4.7;
    });
    mark.look.color = playing ? paint.amber : paint.green;
    mark.look.glow = playing ? 0.5 + beatLight * 0.5 : 0.7;
    m.lamps[0] = { at: [-0.4, 1.7, 0.4], color: m.colors.accent, power: playing ? 0.25 + beatLight * 0.3 : 0.12 };
    return busy;
  };
};

export function Groovebox({ tempo = 104, pattern = DEFAULT, name = "GB-32", onChange, className }: GrooveboxProps) {
  const [grid, setGrid] = React.useState(() => VOICES.map((_, r) => Array.from({ length: STEPS }, (_, c) => pattern[r]?.[c] === "x")));
  const [playing, setPlaying] = React.useState(false);
  const [settings, setSettings] = React.useState<Settings>({ tempo, tone: 0.8, pitch: 0, echo: 0.35 });
  const rig = React.useRef<Rig | null>(null);
  const key = pattern.join("|");
  const setup = React.useCallback<MachineSetup>((m) => build(key.split("|"), { tempo, tone: 0.8, pitch: 0, echo: 0.35 }, name, rig)(m), [key, tempo, name]);
  React.useEffect(() => () => rig.current?.play(false), []);

  const toggle = (r: number, c: number) => {
    const next = grid.map((row, i) => (i === r ? row.map((on, j) => (j === c ? !on : on)) : row));
    setGrid(next);
    rig.current?.pad(r, c);
    onChange?.(next.map((row) => row.map((on) => (on ? "x" : ".")).join("")));
  };
  const change = (by: Partial<Settings>) => {
    const next = { ...settings, ...by };
    setSettings(next);
    rig.current?.set(next);
  };

  return (
    <div className={cn("mx-auto w-full max-w-2xl", className)}>
      <Machine label="Groovebox" setup={setup} view={VIEW} className="aspect-[65/46] w-full">
        <Spot
          name="play"
          label={playing ? "Stop" : "Play"}
          onClick={() => {
            rig.current?.play(!playing);
            setPlaying(!playing);
          }}
        />
        <Knob name="tempo" label="Tempo" value={settings.tempo} min={60} max={180} step={1} format={(v) => `${v} beats per minute`} onChange={(v) => change({ tempo: v })} />
        <Knob name="tone" label="Tone" value={settings.tone} min={0} max={1} step={0.02} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => change({ tone: v })} />
        <Knob name="pitch" label="Pitch" value={settings.pitch} min={-12} max={12} step={1} format={(v) => `${v} semitones`} onChange={(v) => change({ pitch: v })} />
        <Knob name="echo" label="Echo" value={settings.echo} min={0} max={1} step={0.02} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => change({ echo: v })} />
        {grid.map((row, r) => row.map((on, c) => <Spot key={`${r}-${c}`} name={`pad-${r}-${c}`} label={`${VOICES[r]}, step ${c + 1}`} aria-pressed={on} onClick={() => toggle(r, c)} />))}
      </Machine>
    </div>
  );
}
