"use client";
/**
 * CassetteDeck: an audio player as a tape deck. Reels wind from one side to the other, needles follow the sound and the keys clunk.
 *
 * Use when: playing a few audio tracks, like music, a podcast trailer or spoken testimonials, with more character than a progress bar.
 *
 * Usage:
 * ```tsx
 * <CassetteDeck tracks={[{ title: "Side A", artist: "Night Bus", src: "/audio/side-a.mp3" }]} />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Knob, Machine, Spot, ball, blend, box, card, circle, clack, css, drum, extrude, paint, rect, sound as audioContext, tube,
  type MachineSetup, type MachineView, type Part, type V2, type V3, useSame,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type Track = { title: string; artist?: string; src: string };
export type CassetteDeckProps = {
  /** One tape per track. */
  tracks: Track[];
  /** 0 to 1. */
  defaultVolume?: number;
  onTrackChange?: (track: number) => void;
  className?: string;
};

type KeyName = "rewind" | "play" | "forward" | "stop" | "eject";
type Rig = {
  key: (name: KeyName | null) => void;
  tape: (track: number) => void;
  volume: (value: number) => void;
  audio: HTMLAudioElement | null;
  level: () => number;
};

const VIEW: MachineView = { target: [0, 1.88, 0], size: [6.1, 4.7], yaw: 0.26, pitch: 0.17, lens: 25 };
const KEY_NAMES: KeyName[] = ["rewind", "play", "forward", "stop", "eject"];
const TAPE_X = -0.92, TAPE_Y = 0.42, HUB = 0.56;
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const build = (tracks: Track[], volume: number, rig: Rig, wound: () => void): MachineSetup => (m) => {
  const deck = m.joint([0, 1.75, 0], undefined, [-0.09, 0, 0]);
  const metal = { color: paint.steel, metal: 1, rough: 0.34, finish: "brushed", finishScale: 0.5 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.14 } as const;
  const dark = { color: paint.ink, rough: 0.42, coat: 0.35 } as const;
  const front: V3 = [Math.PI / 2, 0, 0];

  m.add(extrude(rect(5.3, 3.3, 0.24), 1.3, 0.1, [], 5), dark, { on: deck });
  const windowHole = rect(3.02, 2.02, 0.12, TAPE_X, TAPE_Y);
  m.add(extrude(rect(5.0, 3.0, 0.14), 0.1, 0.03, [windowHole]), metal, { on: deck, at: [0, 0, 0.66] });
  m.add(box(3.0, 2.0, 0.04), { color: paint.black, rough: 0.8 }, { on: deck, at: [TAPE_X, TAPE_Y, 0.655] });
  // Carrying handle and feet.
  m.add(tube([[-2.3, 1.45, 0], [-2.3, 1.95, 0], [-2.2, 2.08, 0], [2.2, 2.08, 0], [2.3, 1.95, 0], [2.3, 1.45, 0]], 0.07, 12), chrome, { on: deck });
  m.add(tube([[-1.2, 2.08, 0], [1.2, 2.08, 0]], 0.13, 16), { color: paint.rubber, rough: 0.7, finish: "grain" }, { on: deck });
  for (const x of [-2, 2]) m.add(box(0.5, 0.14, 1.2, 0.05), { color: paint.rubber, rough: 0.8 }, { on: deck, at: [x, -1.7, 0] });

  // Spindles, then the tape that sits on them.
  const spindles = [-HUB, HUB].map((x) => {
    const j = m.joint([TAPE_X + x, TAPE_Y + 0.06, 0.7], deck);
    m.add(drum(0.09, 0.26, 0.03), chrome, { on: j, turn: front });
    for (let i = 0; i < 3; i++) m.add(box(0.05, 0.27, 0.2, 0.015), chrome, { on: j, turn: [0, 0, (i / 3) * Math.PI] });
    return j;
  });
  const door = m.joint([TAPE_X, TAPE_Y - 0.98, 0.74], deck);
  const tape = m.joint([0, 0.98, 0], door);
  const hubs: V2[][] = [-HUB, HUB].map((x) => circle(0.19, x, 0.06, 28));
  const slot = rect(0.52, 0.3, 0.05, 0, 0.06);
  m.add(extrude(rect(2.62, 1.68, 0.09), 0.22, 0.03, [...hubs, slot]), { color: [0.17, 0.17, 0.19], rough: 0.4, coat: 0.5 }, { on: tape });
  m.add(extrude([[-0.95, -0.84], [0.95, -0.84], [0.86, -0.5], [-0.86, -0.5]], 0.06, 0.02), { color: [0.13, 0.13, 0.14], rough: 0.5 }, { on: tape, at: [0, 0, 0.12] });
  for (const [x, y] of [[-1.2, 0.74], [1.2, 0.74], [-1.2, -0.74], [1.2, -0.74]]) m.add(drum(0.045, 0.03, 0.01), chrome, { on: tape, at: [x, y, 0.11], turn: front });
  let track = 0;
  const label = m.picture(1024, 512, (ctx, c) => {
    const { title, artist } = tracks[track];
    ctx.fillStyle = css(paint.paper);
    ctx.fillRect(0, 0, 1024, 512);
    [1, 0.72, 0.45].forEach((k, i) => {
      ctx.fillStyle = css(blend(paint.paper, c.accent, k));
      ctx.fillRect(0, 300 + i * 58, 1024, 48);
    });
    ctx.fillStyle = css(paint.ink);
    ctx.fillRect(36, 126, 952, 3);
    ctx.textBaseline = "alphabetic";
    let size = 84;
    do ctx.font = `600 ${(size -= 3)}px ${m.fonts.display}`;
    while (ctx.measureText(title).width > (artist ? 560 : 900));
    ctx.fillText(title, 40, 104);
    if (artist) {
      ctx.textAlign = "right";
      let small = 44;
      do ctx.font = `500 ${(small -= 2)}px ${m.fonts.sans}`;
      while (ctx.measureText(artist).width > 330);
      ctx.fillText(artist, 986, 104);
    }
  });
  m.add(extrude(rect(2.3, 1.16, 0.06), 0.012, 0.003, [...hubs.map((h) => h.map(([x, y]): V2 => [x, y - 0.14])), slot.map(([x, y]): V2 => [x, y - 0.14])]), { picture: label, rough: 0.65 }, { on: tape, at: [0, 0.14, 0.116] });
  // Wound tape: two packs that trade size as it plays.
  const packs = [-HUB, HUB].map((x) => m.add(drum(1, 0.1, 0.02), { color: [0.2, 0.12, 0.08], rough: 0.35, metal: 0.2 }, { on: tape, at: [x, 0.06, -0.02], turn: front, scale: 0.3 }));
  const rings = [-HUB, HUB].map((x) => {
    const j = m.joint([x, 0.06, 0.02], tape);
    m.add(extrude(circle(0.185, 0, 0, 28), 0.16, 0.02, [circle(0.135, 0, 0, 24)]), { color: paint.paper, rough: 0.4 }, { on: j });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      m.add(box(0.05, 0.03, 0.14, 0.008), { color: paint.paper, rough: 0.4 }, { on: j, at: [Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0], turn: [0, 0, a] });
    }
    return j;
  });
  // The door swings out from the bottom with the tape in it.
  m.add(extrude(rect(3.0, 2.0, 0.12), 0.08, 0.03, [rect(2.74, 1.78, 0.08)]), dark, { on: door, at: [0, 0.98, 0.2] });
  m.add(card(rect(2.76, 1.8, 0.08)), { color: [0.7, 0.75, 0.8], opacity: 0.07, rough: 0.05, coat: 1 }, { on: door, at: [0, 0.98, 0.2] });

  // Meters.
  const dial = m.picture(512, 320, (ctx) => {
    ctx.fillStyle = "#ffe9b8";
    ctx.fillRect(0, 0, 512, 320);
    ctx.translate(256, 330);
    ctx.lineWidth = 7;
    ctx.strokeStyle = css(paint.ink);
    ctx.beginPath();
    ctx.arc(0, 0, 230, Math.PI * 1.22, Math.PI * 1.62);
    ctx.stroke();
    ctx.strokeStyle = "#b3160f";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(0, 0, 234, Math.PI * 1.62, Math.PI * 1.78);
    ctx.stroke();
    ctx.font = `600 30px ${m.fonts.sans}`;
    ctx.textAlign = "center";
    ["20", "10", "5", "0", "3"].forEach((t, i) => {
      const a = Math.PI * (1.24 + i * 0.13);
      ctx.fillStyle = i > 2 ? "#b3160f" : css(paint.ink);
      ctx.fillText(t, Math.cos(a) * 262, Math.sin(a) * 262 + 8);
    });
    ctx.fillStyle = css(paint.ink);
    ctx.font = `700 40px ${m.fonts.sans}`;
    ctx.fillText("VU", 0, -110);
  });
  const faces: Part[] = [];
  const needles = [1.06, 0.1].map((y) => {
    m.add(extrude(rect(1.36, 0.86, 0.09), 0.1, 0.035, [rect(1.2, 0.7, 0.05)]), dark, { on: deck, at: [1.7, y, 0.75] });
    faces.push(m.add(card(rect(1.22, 0.72)), { picture: dial, glow: 0.3, rough: 0.7 }, { on: deck, at: [1.7, y, 0.714] }));
    const n = m.joint([1.7, y - 0.4, 0.745], deck);
    m.add(box(0.014, 0.6, 0.008, 0.003), { color: paint.red, rough: 0.5 }, { on: n, at: [0, 0.33, 0] });
    m.add(box(1.2, 0.12, 0.05, 0.015), dark, { on: deck, at: [1.7, y - 0.31, 0.755] });
    m.add(card(rect(1.2, 0.7, 0.05)), { color: [1, 1, 1], opacity: 0.05, rough: 0.04, coat: 1 }, { on: deck, at: [1.7, y, 0.785] });
    return n;
  });

  // Keys, hinged at the back.
  const icons: Record<KeyName, V2[][]> = {
    rewind: [[[0, 0], [0.09, -0.06], [0.09, 0.06]], [[-0.1, 0], [-0.01, -0.06], [-0.01, 0.06]]],
    play: [[[-0.06, -0.075], [0.08, 0], [-0.06, 0.075]]],
    forward: [[[0, 0], [-0.09, 0.06], [-0.09, -0.06]], [[0.1, 0], [0.01, 0.06], [0.01, -0.06]]],
    stop: [rect(0.13, 0.13)],
    eject: [[[-0.09, -0.01], [0.09, -0.01], [0, 0.08]], rect(0.18, 0.035, 0, 0, -0.05)],
  };
  const keys = KEY_NAMES.map((name, i) => {
    const j = m.joint([-2.06 + i * 0.6, -1.03, 0.72], deck);
    m.add(box(0.56, 0.42, 0.34, 0.05), { color: name === "play" ? (c) => c.accent : paint.cream, rough: 0.35, coat: 0.5, spot: name }, { on: j, at: [0, -0.02, 0.12] });
    for (const shape of icons[name]) m.add(card(shape), { color: paint.ink }, { on: j, at: [0, -0.02, 0.292] });
    m.spot(name, j, [0.56, 0.42, 0.34], [0, -0.02, 0.12]);
    return { name, j, down: 0 };
  });
  const knob = m.joint([1.86, -0.96, 0.72], deck);
  m.add(drum(0.33, 0.06, 0.02), dark, { on: deck, at: [1.86, -0.96, 0.73], turn: front });
  m.add(drum(0.27, 0.3, 0.04), { color: paint.chrome, metal: 1, rough: 0.2, spot: "volume" }, { on: knob, at: [0, 0, 0.16], turn: front });
  m.add(box(0.03, 0.14, 0.02, 0.006), { color: (c) => c.accent, glow: 0.3 }, { on: knob, at: [0, 0.16, 0.315] });
  m.spot("volume", deck, [0.66, 0.66, 0.3], [1.86, -0.96, 0.86]);
  const lamp = m.add(ball(0.045), { color: paint.red, glow: 1 }, { on: deck, at: [1.2, -0.96, 0.72] });

  let latched: KeyName | null = null, open = 0, swap = -1, turn = 0, level = 0, vol = volume, played = -1;
  rig.key = (name) => {
    latched = name;
    clack(480, 0.09, 0.4);
    m.wake();
  };
  rig.tape = (next) => {
    if (m.still) {
      track = next;
      label.draw();
    } else swap = next;
    played = -1;
    m.wake();
  };
  rig.volume = (v) => {
    vol = v;
    m.wake();
  };
  return (dt) => {
    const audio = rig.audio, long = audio?.duration || 0;
    const winding = latched === "rewind" || latched === "forward";
    if (winding && audio && long) {
      const to = clamp(audio.currentTime + (latched === "forward" ? 1 : -1) * dt * Math.max(8, long / 5), 0, long - 0.05);
      audio.currentTime = to;
      if (to <= 0 || to >= long - 0.06) wound();
    }
    const at = long ? clamp(audio!.currentTime / long) : 0.12;
    const speed = latched === "play" && !audio?.paused ? 2.4 : latched === "forward" ? 17 : latched === "rewind" ? -17 : 0;
    // The door opens, the tapes change over, and it shuts.
    const goal = swap >= 0 ? 1 : 0;
    open = m.ease(open, goal, 7, dt);
    if (swap >= 0 && open > 0.97) {
      track = swap;
      swap = -1;
      label.draw();
    }
    door.turn[0] = open * 0.5;
    tape.at = [0, 0.98 + Math.max(0, open - 0.45) * 2.6, 0];
    const small = 0.24, big = 0.8, size = (share: number) => Math.sqrt(small ** 2 + (big ** 2 - small ** 2) * share);
    const [a, b] = [size(1 - at), size(at)];
    packs[0].scale = a;
    packs[1].scale = b;
    turn -= speed * dt;
    // The fuller reel turns slower.
    [rings[0], spindles[0]].forEach((j) => (j.turn[2] = (turn * 0.5) / a));
    [rings[1], spindles[1]].forEach((j) => (j.turn[2] = 0.4 + (turn * 0.5) / b));
    level = m.ease(level, latched === "play" ? rig.level() : 0, 9, dt);
    needles.forEach((n, i) => (n.turn[2] = 0.78 - clamp(level * (i ? 0.92 : 1) + Math.sin(turn * 9 + i * 2) * 0.03 * Math.sign(level)) * 1.45));
    let busy = open > 0 || swap >= 0 || speed !== 0 || level > 0;
    for (const k of keys) {
      const to = k.name === latched ? 1 : 0;
      busy ||= k.down !== to;
      k.down = m.ease(k.down, to, 18, dt);
      k.j.at[2] = 0.72 - k.down * 0.13;
      k.j.turn[0] = k.down * 0.12;
    }
    knob.turn[2] = 2.3 - vol * 4.6;
    lamp.look.glow = latched === "play" ? 1 : 0.05;
    faces.forEach((f) => (f.look.glow = latched === "play" ? 0.42 : 0.16));
    // Seeking while stopped still moves the reels.
    if (played !== at) busy = true;
    played = at;
    return busy;
  };
};

export function CassetteDeck({ tracks, defaultVolume = 0.8, onTrackChange, className }: CassetteDeckProps) {
  const [track, setTrack] = React.useState(0);
  const [latched, setLatched] = React.useState<KeyName | null>(null);
  const [clock, setClock] = React.useState({ at: 0, long: 0 });
  const [volume, setVolume] = React.useState(defaultVolume);
  const [failed, setFailed] = React.useState(false);
  const audio = React.useRef<HTMLAudioElement>(null);
  const stopWinding = React.useRef(() => {});
  const rig = React.useRef<Rig>({ key() {}, tape() {}, volume() {}, audio: null, level: () => 0 });
  const list = useSame(tracks);
  const setup = React.useCallback<MachineSetup>((m) => build(list, defaultVolume, rig.current, () => stopWinding.current())(m), [list, defaultVolume]);

  const latch = (name: KeyName | null) => {
    setLatched(name);
    rig.current.key(name);
  };
  React.useEffect(() => {
    rig.current.audio = audio.current;
    stopWinding.current = () => latch(null);
  });
  React.useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  const listen = () => {
    const el = audio.current!;
    // Files from another site can't be measured, so their needles follow the time instead.
    if (new URL(el.currentSrc || el.src, location.href).origin !== location.origin) {
      rig.current.level = () => 0.5 + 0.18 * Math.sin(el.currentTime * 7) + 0.14 * Math.sin(el.currentTime * 17.3);
      return;
    }
    if (el.dataset.wired) return;
    el.dataset.wired = "1";
    const ctx = audioContext(), meter = new AnalyserNode(ctx, { fftSize: 512, smoothingTimeConstant: 0.5 }), data = new Uint8Array(512);
    ctx.createMediaElementSource(el).connect(meter).connect(ctx.destination);
    rig.current.level = () => {
      meter.getByteTimeDomainData(data);
      return clamp(Math.sqrt(data.reduce((s, v) => s + ((v - 128) / 128) ** 2, 0) / data.length) * 3.4);
    };
  };
  const press = (name: KeyName) => {
    const el = audio.current!;
    audioContext();
    if (name === "eject") {
      const next = (track + 1) % tracks.length;
      el.pause();
      latch(null);
      setTrack(next);
      setFailed(false);
      rig.current.tape(next);
      onTrackChange?.(next);
    } else if (name === "stop" || name === latched) {
      el.pause();
      latch(null);
    } else if (name === "play") {
      listen();
      latch("play");
      el.play().catch(() => {
        latch(null);
        setFailed(true);
      });
    } else {
      el.pause();
      latch(name);
    }
  };
  const now = tracks[track];
  const names: Record<KeyName, string> = { rewind: "Rewind", play: latched === "play" ? "Pause" : "Play", forward: "Fast forward", stop: "Stop", eject: "Eject and load the next tape" };

  return (
    <div className={cn("mx-auto flex w-full max-w-2xl flex-col items-center gap-3", className)}>
      <audio
        ref={audio}
        src={now.src}
        preload="metadata"
        onLoadedMetadata={(e) => setClock({ at: 0, long: e.currentTarget.duration })}
        onTimeUpdate={(e) => setClock({ at: e.currentTarget.currentTime, long: e.currentTarget.duration || 0 })}
        onEnded={() => latch(null)}
        onError={() => setFailed(true)}
      />
      <Machine label="Cassette deck" setup={setup} view={VIEW} className="aspect-[61/47] w-full">
        {KEY_NAMES.map((name) => (
          <Spot key={name} name={name} label={names[name]} onClick={() => press(name)} />
        ))}
        <Knob name="volume" label="Volume" value={volume} min={0} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => { setVolume(v); rig.current.volume(v); }} />
      </Machine>
      <div className="flex w-full max-w-sm flex-col gap-2 px-4">
        <div className="flex items-baseline justify-between gap-4">
          <p aria-live="polite" className="min-w-0 text-foreground">
            <span className="font-medium">{now.title}</span>
            {now.artist && <span className="text-muted"> {now.artist}</span>}
          </p>
          <p className="shrink-0 text-sm text-muted tabular-nums">
            {time(clock.at)} / {time(clock.long || 0)}
          </p>
        </div>
        <input
          type="range"
          aria-label="Position in the track"
          aria-valuetext={`${time(clock.at)} of ${time(clock.long || 0)}`}
          min={0}
          max={clock.long || 1}
          step={0.1}
          value={clock.at}
          onChange={(e) => {
            const at = Number(e.target.value);
            audio.current!.currentTime = at;
            setClock({ ...clock, at });
            rig.current.volume(volume);
          }}
          className="h-6 w-full cursor-pointer rounded-control accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        {failed && <p role="alert" className="text-sm text-danger">This tape won&apos;t play. Eject it to try the next one.</p>}
      </div>
    </div>
  );
}
