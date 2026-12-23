"use client";
/**
 * RetroTv: a wooden television with a real channel knob, snow between channels and a picture tube that shrinks to a dot when you switch it off.
 *
 * Use when: showing a few videos, case studies or projects one at a time, where flicking through them should be part of the fun.
 *
 * Usage:
 * ```tsx
 * <RetroTv
 *   channels={[
 *     { title: "Harbour rebrand", description: "Identity and site, 2026", image: "/work/harbour.jpg", href: "/work/harbour" },
 *     { title: "Launch film", video: "/work/launch.mp4" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Machine, Spot, ball, box, card, circle, clack, css, drum, extrude, inkOn, lathe, paint, rect, tube, tubeFace, useTurn,
  type MachineSetup, type MachineView, type Stage, useSame,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type TvChannel = {
  title: string;
  description?: string;
  /** Picture to show. Also the poster while a video loads. */
  image?: string;
  /** Plays without sound, on a loop. Same site, or a server that allows it to be read (CORS). */
  video?: string;
  href?: string;
};

export type RetroTvProps = {
  channels: TvChannel[];
  /** Which channel is on first, counting from 0. */
  initialChannel?: number;
  /** Text of the link under the set. */
  linkLabel?: string;
  /** Clicks when the knob turns. */
  sound?: boolean;
  onChange?: (channel: number) => void;
  className?: string;
};

type Rig = { tune: (to: number, by: number) => void; power: (on: boolean) => void; turn: (by: number) => void };

const VIEW: MachineView = { target: [0, 2.4, 0], size: [5.7, 5.7], yaw: -0.24, pitch: 0.13, lens: 26 };
const STEP = Math.PI / 6;

const build = (channels: TvChannel[], first: number, rig: React.RefObject<Rig | null>): MachineSetup => (m: Stage) => {
  const set = m.joint([0, 2.2, 0]);
  const wood = { color: paint.walnut, finish: "wood", rough: 0.42, coat: 0.55 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.16 } as const;
  m.add(extrude(rect(4.5, 3.1, 0.34), 2.3, 0.08, [rect(4.12, 2.72, 0.2)], 4), wood, { on: set });
  m.add(box(4.2, 2.8, 0.2, 0.06), { ...wood, coat: 0 }, { on: set, at: [0, 0, -1] });
  const tubeX = -0.52;
  m.add(extrude(rect(4.14, 2.74, 0.2), 0.3, 0.04, [rect(2.78, 2.22, 0.36, tubeX, 0)]), { color: (c) => c.accent, rough: 0.4, coat: 0.5 }, { on: set, at: [0, 0, 0.87] });
  m.add(extrude(rect(2.98, 2.42, 0.42), 0.16, 0.05, [rect(2.72, 2.16, 0.34)]), chrome, { on: set, at: [tubeX, 0, 1.02] });
  m.add(extrude(rect(3.04, 2.48, 0.36), 0.34, 0.08, [rect(2.5, 1.96, 0.36)]), { color: paint.rubber, rough: 0.6 }, { on: set, at: [tubeX, 0, 0.82] });

  const pictures = channels.map(() => null as HTMLImageElement | HTMLVideoElement | null);
  let channel = first, shown = first, label = 1.6;
  const pan = { t: 0 };
  const picture = m.picture(640, 500, (ctx, c) => {
    const source = pictures[shown], { width: w, height: h } = ctx.canvas;
    const sw = source instanceof HTMLVideoElement ? source.videoWidth : (source?.naturalWidth ?? 0);
    const sh = source instanceof HTMLVideoElement ? source.videoHeight : (source?.naturalHeight ?? 0);
    if (source && sw && sh) {
      // Stills drift slowly, so the picture feels broadcast.
      const zoom = Math.max(w / sw, h / sh) * (source instanceof HTMLVideoElement ? 1 : 1.12 + Math.sin(pan.t * 0.21) * 0.05);
      ctx.drawImage(source, (w - sw * zoom) / 2 + Math.sin(pan.t * 0.17) * w * 0.025, (h - sh * zoom) / 2, sw * zoom, sh * zoom);
    } else {
      const bars = [c.foreground, c.accent, c.muted, c.surface, c.primary, c.accent, c.background];
      bars.forEach((b, i) => {
        ctx.fillStyle = css(b);
        ctx.fillRect((i * w) / bars.length, 0, w / bars.length + 1, h);
      });
    }
    ctx.font = `700 54px ${m.fonts.mono}`;
    ctx.textBaseline = "top";
    ctx.textAlign = "right";
    ctx.lineJoin = "round";
    ctx.lineWidth = 10;
    if (label > 0) {
      ctx.strokeStyle = "rgb(0 20 0 / .7)";
      ctx.fillStyle = css(paint.green);
      for (const put of ["strokeText", "fillText"] as const) ctx[put](`CH ${shown + 1}`, w - 54, 44);
    }
  });
  const screen = { on: 1, noise: 0.05, tear: 0, lines: 190 };
  m.add(tubeFace(2.66, 2.1, 0.17), { picture, glow: 1.15, screen, rough: 0.07 }, { on: set, at: [tubeX, 0, 0.86] });

  // The panel on the right.
  const panel = m.joint([1.52, 0, 1.03], set);
  const face = m.picture(256, 256, (ctx, c) => {
    ctx.translate(128, 128);
    ctx.fillStyle = css(inkOn(c.accent));
    ctx.font = `600 30px ${m.fonts.sans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const a = i * STEP;
      ctx.fillText(String(i + 1), Math.sin(a) * 108, -Math.cos(a) * 108);
    }
  });
  m.add(card(circle(0.52)), { picture: face, opacity: 0.99 }, { on: panel, at: [0, 0.74, 0.003] });
  const knob = m.joint([0, 0.74, 0], panel);
  const grip = Array.from({ length: 96 }, (_, i): [number, number] => {
    const a = (i / 96) * Math.PI * 2, r = 0.31 + 0.012 * Math.sign(Math.sin(a * 24));
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  m.add(extrude(grip, 0.24, 0.03), { color: paint.ink, rough: 0.35, spot: "knob" }, { on: knob, at: [0, 0, 0.12] });
  m.add(card(circle(0.25)), { color: paint.steel, metal: 1, rough: 0.3, finish: "brushed", spot: "knob" }, { on: knob, at: [0, 0, 0.243] });
  m.add(box(0.05, 0.27, 0.03, 0.01), { color: paint.red, rough: 0.4 }, { on: knob, at: [0, 0.13, 0.245] });
  m.spot("knob", panel, [0.7, 0.7, 0.2], [0, 0.74, 0.15]);

  const keys = [["down", -0.17], ["up", 0.17]].map(([name, x]) => {
    const key = m.add(box(0.29, 0.2, 0.14, 0.03), { color: paint.cream, rough: 0.35, coat: 0.4, spot: String(name) }, { on: panel, at: [Number(x), 0.06, 0.05] });
    const arrow = name === "up" ? 1 : -1;
    m.add(card([[-0.05, -0.03 * arrow], [0.05, -0.03 * arrow], [0, 0.045 * arrow]]), { color: paint.ink }, { on: key, at: [0, 0, 0.072] });
    m.spot(String(name), key, [0.29, 0.2, 0.14]);
    return key;
  });
  m.add(card(rect(0.72, 0.66, 0.08)), { color: paint.ink, finish: "holes", finishScale: 0.95, rough: 0.6 }, { on: panel, at: [0, -0.46, 0.003] });
  m.add(extrude(rect(0.8, 0.74, 0.1), 0.05, 0.02, [rect(0.7, 0.64, 0.07)]), chrome, { on: panel, at: [0, -0.46, 0.01] });
  const button = m.add(drum(0.1, 0.12, 0.025), { color: paint.red, rough: 0.3, coat: 0.6, spot: "power" }, { on: panel, at: [-0.2, -1.04, 0.05], turn: [Math.PI / 2, 0, 0] });
  m.spot("power", panel, [0.24, 0.24, 0.1], [-0.2, -1.04, 0.06]);
  const pilot = m.add(ball(0.04), { color: paint.green, glow: 1 }, { on: panel, at: [0.2, -1.04, 0.02] });

  // Aerial and legs.
  m.add(drum(0.34, 0.16, 0.06), { color: paint.ink, rough: 0.35 }, { on: set, at: [0, 1.61, -0.2] });
  for (const side of [-1, 1]) {
    const rod = m.joint([0.1 * side, 1.66, -0.2], set, [0, 0, -0.62 * side]);
    m.add(tube([[0, 0, 0], [0, 0.8, 0]], 0.024), chrome, { on: rod });
    m.add(tube([[0, 0.8, 0], [0, 1.42, 0]], 0.014), chrome, { on: rod });
    m.add(ball(0.045), chrome, { on: rod, at: [0, 1.43, 0] });
    for (const z of [-0.75, 0.75]) {
      const leg = m.joint([1.75 * side, -1.5, z], set, [-0.14 * Math.sign(z), 0, 0.16 * side]);
      m.add(lathe([[0, -0.7], [0.06, -0.7], [0.12, 0.05], [0, 0.05]]), wood, { on: leg });
      m.add(lathe([[0, -0.72], [0.066, -0.72], [0.082, -0.52], [0, -0.52]]), { color: paint.brass, metal: 1, rough: 0.25 }, { on: leg });
    }
  }

  let on = true, burst = 0, knobAt = first * STEP, knobGoal = knobAt, wait = -1, since = 0;
  const pressed = { down: 0, up: 0, power: 0 };
  const video = () => pictures[channel] instanceof HTMLVideoElement ? (pictures[channel] as HTMLVideoElement) : null;
  const ready = () => {
    picture.draw();
    m.wake();
  };
  channels.forEach((c, i) => {
    if (c.image) {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        pictures[i] ??= image;
        ready();
      };
      image.src = c.image;
    }
    if (c.video) {
      const film = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, crossOrigin: "anonymous", src: c.video, preload: i === first ? "auto" : "metadata" });
      film.onloadeddata = () => {
        pictures[i] = film;
        if (i === channel && !m.still) void film.play().catch(() => {});
        ready();
      };
    }
  });

  rig.current = {
    tune(to, by) {
      if (by) pressed[by > 0 ? "up" : "down"] = 1;
      video()?.pause();
      channel = to;
      // Turn whichever way is asked, and never spin back past the start.
      const goal = to * STEP, full = Math.PI * 2;
      knobGoal = by ? knobGoal + by * STEP : goal + Math.round((knobAt - goal) / full) * full;
      wait = m.still ? 0 : 0.16;
      burst = m.still ? 0 : 1;
      m.wake();
    },
    turn(by) {
      knobAt += by;
      knobGoal = knobAt;
      burst = Math.max(burst, 0.55);
      m.wake();
    },
    power(next) {
      on = next;
      pressed.power = 1;
      if (on) label = 1.6;
      m.wake();
    },
  };

  return (dt, time) => {
    knobAt = m.ease(knobAt, knobGoal, 16, dt);
    knob.turn[2] = -knobAt;
    for (const k of ["down", "up", "power"] as const) pressed[k] = m.ease(pressed[k], 0, 9, dt);
    keys[0].at[2] = 0.05 - pressed.down * 0.04;
    keys[1].at[2] = 0.05 - pressed.up * 0.04;
    button.at[2] = 0.05 - (on ? 0.03 : 0) - pressed.power * 0.03;
    screen.on = m.still ? Number(on) : clamp(screen.on + (on ? dt * 1.9 : -dt * 2.6));
    if (wait >= 0 && (wait -= dt) < 0) {
      shown = channel;
      label = 1.8;
      pan.t = 0;
      if (!m.still) void video()?.play().catch(() => {});
      picture.draw();
    }
    if (wait < 0) burst = m.ease(burst, 0, 5, dt);
    screen.noise = 0.045 + burst * 0.95;
    screen.tear = burst * (0.6 + 0.4 * Math.sin(time * 40));
    pilot.look.glow = on ? 1 : 0;
    pilot.look.color = on ? paint.green : [0.1, 0.25, 0.13];
    m.lamps[0] = { at: [tubeX, 2.2, 2], color: m.colors.accent.map((v) => 0.5 + v * 0.5) as [number, number, number], power: screen.on * (0.5 + burst * 0.4) };
    if (m.still) return false;
    pan.t += dt;
    const had = label;
    label -= dt;
    // The picture is redrawn 30 times a second at most.
    since += dt;
    if (on && (since > 0.032 || (had > 0 && label <= 0))) {
      since = 0;
      picture.draw();
    }
    return on || screen.on > 0 || pressed.power > 0;
  };
};

export function RetroTv({ channels, initialChannel = 0, linkLabel = "Open", sound = false, onChange, className }: RetroTvProps) {
  const [channel, setChannel] = React.useState(initialChannel);
  const [on, setOn] = React.useState(true);
  const rig = React.useRef<Rig | null>(null);
  const list = useSame(channels);
  const setup = React.useCallback<MachineSetup>((m) => build(list, initialChannel, rig)(m), [list, initialChannel]);
  const now = channels[channel];

  const tune = (by: number, quiet = false) => {
    const to = (channel + by + channels.length) % channels.length;
    setChannel(to);
    onChange?.(to);
    if (sound) clack(900, 0.06);
    if (!on) {
      setOn(true);
      rig.current?.power(true);
    }
    rig.current?.tune(to, quiet ? 0 : by);
  };
  const left = React.useRef(0);
  const turn = useTurn(
    (by) => {
      rig.current?.turn(by);
      left.current += by;
      if (Math.abs(left.current) < STEP * 0.8) return;
      tune(Math.sign(left.current), true);
      left.current = 0;
    },
    { onStart: () => (left.current = 0) },
  );

  return (
    <div className={cn("mx-auto flex w-full max-w-2xl flex-col items-center gap-2", className)}>
      <Machine label="Television" setup={setup} view={VIEW} pausable className="aspect-square w-full">
        <Spot name="knob" label="Next channel" className="cursor-grab rounded-full active:cursor-grabbing" onClick={() => tune(1)} {...turn} />
        <Spot name="down" label="Previous channel" onClick={() => tune(-1)} />
        <Spot name="up" label="Channel up" onClick={() => tune(1)} />
        <Spot
          name="power"
          label="Power"
          aria-pressed={on}
          className="rounded-full"
          onClick={() => {
            if (sound) clack(500, 0.08);
            setOn(!on);
            rig.current?.power(!on);
          }}
        />
      </Machine>
      <div aria-live="polite" className="flex min-h-24 w-full max-w-sm flex-col items-center gap-1 px-4 text-center">
        {on ? (
          <>
            <p className="text-lg font-medium text-balance text-foreground">{now.title}</p>
            {now.description && <p className="text-sm text-pretty text-muted">{now.description}</p>}
            {now.href && (
              <a href={now.href} className="mt-1 rounded-control text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                {linkLabel}
                <span className="sr-only"> {now.title}</span>
              </a>
            )}
          </>
        ) : (
          <p className="text-sm text-muted">The set is off.</p>
        )}
      </div>
    </div>
  );
}
