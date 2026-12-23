"use client";
/**
 * InstantCamera: press the shutter and a photo slides out, then develops in front of you. Uses your pictures or the visitor's own camera.
 *
 * Use when: showing team or event photos one by one, or letting visitors take a picture for a profile or guest book.
 *
 * Usage:
 * ```tsx
 * <InstantCamera photos={[{ src: "/team/ana.jpg", caption: "Ana, design" }]} />
 * <InstantCamera photos={samples} webcam onPhoto={(png) => saveAvatar(png)} />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import {
  Machine, Spot, blend, box, card, circle, clack, css, drum, extrude, lathe, paint, rect, rounded,
  type MachineSetup, type MachineView, type Rgb, type V2, type V3,
} from "@/lib/machine";
import { cn } from "@/lib/utils";

export type CameraPhoto = { src: string; /** Written under the picture. */ caption?: string };
export type InstantCameraProps = {
  photos: CameraPhoto[];
  /** Offers the visitor's own camera. Pictures stay on their device unless you use `onPhoto`. */
  webcam?: boolean;
  /** Seconds a photo takes to develop. Shaking it is quicker. */
  developSeconds?: number;
  sound?: boolean;
  /** Called with each photo that comes out. Webcam pictures are data URLs. */
  onPhoto?: (src: string) => void;
  className?: string;
};

type Shot = { image: CanvasImageSource; width: number; height: number; caption: string };
type Rig = { shoot: (shot: Shot) => void; shake: (by: number) => void; live: (video: HTMLVideoElement | null) => void };

const VIEW: MachineView = { target: [0.35, 1.62, 0.3], size: [7.4, 5], yaw: 0.2, pitch: 0.2, lens: 25 };
const CAMERA_X = -1.05;
const PHOTO: V2 = [1.72, 2.08];

const build = (first: string, seconds: number, sound: boolean, rig: React.RefObject<Rig | null>, developed: () => void): MachineSetup => (m) => {
  const body = m.joint([CAMERA_X, 0, 0]);
  const shell = { color: paint.cream, rough: 0.42, coat: 0.35, finish: "grain", finishScale: 0.9 } as const;
  const dark = { color: paint.ink, rough: 0.38, coat: 0.4 } as const;
  const chrome = { color: paint.chrome, metal: 1, rough: 0.14 } as const;
  const sideways: V3 = [0, -Math.PI / 2, 0], front: V3 = [Math.PI / 2, 0, 0];

  // Seen from the side it is a low box with a sloping hood.
  m.add(extrude(rounded([[1.5, 0.05], [1.5, 1.22], [-1.5, 1.22], [-1.5, 0.05]], 0.17), 3.3, 0.15, [], 5), shell, { on: body, turn: sideways });
  m.add(extrude(rounded([[1.02, 1.05], [0.9, 2.74, 0.24], [-0.35, 2.82, 0.4], [-1.42, 1.3, 0.2], [-1.42, 1.05]], 0.1, { steps: 9 }), 3.24, 0.15, [], 5), dark, { on: body, turn: sideways });
  const plate = m.joint([0, 1.93, 0.985], body, [-0.07, 0, 0]);
  m.add(box(3.0, 1.5, 0.08, 0.03, 0.12), dark, { on: plate });

  // Lens.
  const lens = m.joint([0.18, 0.0, 0.04], plate);
  m.add(lathe(rounded([[0, 0], [0.72, 0], [0.68, 0.16], [0.6, 0.16], [0.58, 0.3], [0.5, 0.3], [0.46, 0.16], [0, 0.1]], 0.025, { open: true }), { sides: 64 }), { color: paint.rubber, rough: 0.35, coat: 0.5 }, { on: lens, turn: front });
  m.add(lathe(rounded([[0.6, 0.1], [0.665, 0.1], [0.64, 0.19], [0.6, 0.19]], 0.01, { open: true }), { sides: 64 }), chrome, { on: lens, turn: front });
  m.add(drum(0.3, 0.05, 0.02), { color: paint.black, rough: 0.2 }, { on: lens, at: [0, 0, 0.14], turn: front });
  // The visitor's own camera shows up in the glass.
  let feed: HTMLVideoElement | null = null;
  const reflection = m.picture(256, 256, (ctx, c) => {
    if (feed?.videoWidth) {
      const s = Math.max(256 / feed.videoWidth, 256 / feed.videoHeight), w = feed.videoWidth * s, h = feed.videoHeight * s;
      ctx.translate(256, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(feed, (256 - w) / 2, (256 - h) / 2, w, h);
      return;
    }
    const g = ctx.createRadialGradient(110, 100, 8, 128, 128, 140);
    g.addColorStop(0, css(blend(c.accent, [0.35, 0.2, 0.6], 0.6)));
    g.addColorStop(0.45, "#141a33");
    g.addColorStop(1, "#04050a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const glass = m.add(lathe([[0.27, 0.16], [0.22, 0.205], [0.14, 0.235], [0.07, 0.247], [0, 0.25]]), { picture: reflection, rough: 0.05, coat: 1, glow: 0.12 }, { on: lens, turn: [Math.PI / 2, 0, 0] });

  // Flash, finder, light meter, dial.
  m.add(box(0.86, 0.36, 0.1, 0.03), chrome, { on: plate, at: [-0.98, 0.5, 0.03] });
  const flash = m.add(box(0.76, 0.27, 0.06, 0.02), { color: [0.93, 0.95, 1], rough: 0.25, coat: 1, glow: 0.1, finish: "weave", finishScale: 1.2 }, { on: plate, at: [-0.98, 0.5, 0.07] });
  m.add(box(0.46, 0.36, 0.14, 0.04), dark, { on: plate, at: [1.14, 0.5, 0.05] });
  m.add(card(rect(0.32, 0.22, 0.03)), { color: [0.12, 0.16, 0.24], rough: 0.04, coat: 1 }, { on: plate, at: [1.14, 0.5, 0.122] });
  m.add(drum(0.1, 0.08, 0.02), chrome, { on: plate, at: [1.16, 0.06, 0.06], turn: front });
  m.add(card(circle(0.065)), { color: [0.05, 0.05, 0.08], rough: 0.05, coat: 1 }, { on: plate, at: [1.16, 0.06, 0.102] });
  const button = m.joint([-1.12, -0.24, 0.05], plate);
  m.add(drum(0.23, 0.05, 0.015), chrome, { on: button, turn: front });
  const shutter = m.add(drum(0.18, 0.14, 0.035), { color: (c) => c.accent, rough: 0.28, coat: 0.8, spot: "shutter" }, { on: button, at: [0, 0, 0.06], turn: front });
  m.spot("shutter", button, [0.48, 0.48, 0.2], [0, 0, 0.06]);

  // Stripe down the front and the slot where photos come out.
  const stripe = m.picture(300, 64, (ctx, c) => {
    const hues: Rgb[] = [blend(c.accent, [0, 0, 0], 0.25), c.accent, blend(c.accent, paint.amber as Rgb, 0.7), [0.35, 0.62, 0.42], [0.2, 0.45, 0.72]];
    hues.forEach((h, i) => {
      ctx.fillStyle = css(h);
      ctx.fillRect(i * 60, 0, 60, 64);
    });
  });
  m.add(card(rect(0.5, 0.36)), { picture: stripe, rough: 0.45, coat: 0.4 }, { on: body, at: [0.18, 0.96, 1.503] });
  m.add(box(2.2, 0.3, 0.06, 0.02, 0.08), dark, { on: body, at: [0, 0.52, 1.49] });
  m.add(box(1.9, 0.07, 0.03, 0.01), { color: paint.black, rough: 0.9 }, { on: body, at: [0, 0.52, 1.515] });

  // Two photos take turns: the new one develops while the last one lies on the table.
  const make = () => {
    const state = { shot: null as Shot | null, done: 1, drawn: -1 };
    const face = m.picture(688, 832, (ctx) => {
      ctx.fillStyle = "#fbfaf6";
      ctx.fillRect(0, 0, 688, 832);
      const [x, y, s] = [48, 54, 592], { shot, done } = state;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, s, s);
      ctx.clip();
      ctx.fillStyle = "#232a26";
      ctx.fillRect(x, y, s, s);
      if (shot) {
        const k = Math.max(s / shot.width, s / shot.height);
        ctx.globalAlpha = clamp((done - 0.08) * 1.5);
        ctx.drawImage(shot.image, x + (s - shot.width * k) / 2, y + (s - shot.height * k) / 2, shot.width * k, shot.height * k);
        // The chemistry clears last: a green cast, then the shadows.
        ctx.globalAlpha = clamp(1 - done) * 0.75;
        ctx.fillStyle = "#4d6152";
        ctx.fillRect(x, y, s, s);
        ctx.globalAlpha = 0.07;
        ctx.fillStyle = "#ffb060";
        ctx.fillRect(x, y, s, s);
      }
      ctx.restore();
      ctx.strokeStyle = "rgb(0 0 0 / .18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, s, s);
      if (shot) {
        ctx.fillStyle = css(paint.ink, 0.85);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        let size = 52;
        do ctx.font = `500 ${(size -= 2)}px ${m.fonts.sans}`;
        while (ctx.measureText(shot.caption).width > 580);
        ctx.fillText(shot.caption, 344, 742);
      }
    });
    const joint = m.joint();
    m.add(box(PHOTO[0], PHOTO[1], 0.025, 0.006, 0.03), { color: paint.paper, rough: 0.6 }, { on: joint });
    m.add(card(rect(PHOTO[0], PHOTO[1], 0.03)), { picture: face, rough: 0.35, coat: 0.6 }, { on: joint, at: [0, 0, 0.0135] });
    joint.hidden = true;
    return { state, face, joint, t: 0, from: [0, 0, 0] as V3 };
  };
  const pair = [make(), make()];
  let now = 0, press = 0, burst = 0, jiggle = 0, told = true;
  const photo = m.joint([2.15, 1.35, 1.3]);
  m.spot("photo", photo, [PHOTO[0], PHOTO[1], 0.1]);

  const start = new Image();
  start.crossOrigin = "anonymous";
  start.src = first;
  // One finished photo is already out, so the picture explains itself.
  start.onload = () => {
    if (pair.some((p) => p.state.shot)) return;
    pair[0].state.shot = { image: start, width: start.naturalWidth, height: start.naturalHeight, caption: "" };
    pair[0].t = 9;
    pair[0].joint.hidden = false;
    pair[0].face.draw();
    m.wake();
  };
  const held: V3 = [2.15, 1.35, 1.3];
  rig.current = {
    shoot(shot) {
      now = 1 - now;
      const p = pair[now];
      Object.assign(p.state, { shot, done: m.still ? 1 : 0, drawn: -1 });
      p.t = m.still ? 9 : -0.35;
      p.joint.hidden = false;
      pair[1 - now].t = Math.max(pair[1 - now].t, 9);
      press = burst = 1;
      told = false;
      p.face.draw();
      if (sound) {
        clack(2600, 0.05, 0.5);
        setTimeout(() => clack(240, 0.8, 0.2), 260);
      }
      m.wake();
    },
    shake(by) {
      jiggle = Math.min(1, jiggle + by);
      m.wake();
    },
    live(video) {
      feed = video;
      reflection.draw();
      m.wake();
    },
  };
  let since = 0;
  return (dt, time) => {
    press = m.ease(press, 0, 9, dt);
    burst = m.ease(burst, 0, 5.5, dt);
    jiggle = m.ease(jiggle, 0, 1.9, dt);
    shutter.at[2] = 0.06 - press * 0.07;
    flash.look.glow = 0.1 + burst * 4;
    glass.look.glow = feed ? 0.75 : 0.12;
    m.lamps[0] = { at: [CAMERA_X - 0.9, 2.6, 2.2], color: [0.9, 0.95, 1], power: burst * 3.5 };
    let busy = press > 0 || burst > 0 || jiggle > 0;
    pair.forEach((p, i) => {
      if (p.joint.hidden) return;
      const newest = i === now;
      p.t += dt;
      // Out of the slot with the motor, then up to face the viewer.
      const out = clamp(p.t / 1.05), up = clamp((p.t - 1.1) / 0.75), e = up * up * (3 - 2 * up);
      const flat: V3 = [CAMERA_X, 0.52, 1.5 - PHOTO[1] / 2 + out * (PHOTO[1] * 0.93)];
      const lie = clamp(newest ? 0 : (p.from[0] = m.ease(p.from[0], 1, 5, dt)));
      if (newest) p.from[0] = 0;
      const wave = Math.sin(time * 34) * jiggle;
      p.joint.at = [0, 1, 2].map((k) => {
        const v = flat[k] + (held[k] - flat[k]) * e + (k === 1 ? Math.sin(up * Math.PI) * 0.5 : 0);
        return v + ([3.05, 0.02, -0.55][k] - v) * lie;
      }) as V3;
      p.joint.at[1] += Math.sin(lie * Math.PI) * 0.35;
      p.joint.turn = [(-Math.PI / 2) * (1 - e) - 0.08 * e + (-Math.PI / 2 + 0.08) * lie, (-0.1 * e) * (1 - lie), (0.06 * e + wave * 0.11) * (1 - lie) - 0.35 * lie];
      p.joint.at[0] += wave * 0.09 * (1 - lie);
      if (p.t < 2 || (!newest && lie < 1)) busy = true;
      if (p.state.done < 1) {
        busy = true;
        if (p.t > 0.6) p.state.done = Math.min(1, p.state.done + (dt / seconds) * (1 + jiggle * 5));
        since += dt;
        if (since > 0.06 || p.state.done === 1) {
          since = 0;
          p.face.draw();
        }
      }
      if (newest && p.state.done === 1 && !told) {
        told = true;
        developed();
      }
    });
    if (feed) {
      reflection.draw();
      busy = true;
    }
    return busy;
  };
};

export function InstantCamera({ photos, webcam = false, developSeconds = 5, sound = false, onPhoto, className }: InstantCameraProps) {
  const [next, setNext] = React.useState(0);
  const [state, setState] = React.useState<"ready" | "developing" | "done">("ready");
  const [caption, setCaption] = React.useState("");
  const [camera, setCamera] = React.useState<"off" | "asking" | "on" | "blocked">("off");
  const rig = React.useRef<Rig | null>(null);
  const video = React.useRef<HTMLVideoElement>(null);
  const stream = React.useRef<MediaStream | null>(null);
  const first = photos.at(-1)?.src ?? "";
  const setup = React.useCallback<MachineSetup>((m) => build(first, developSeconds, sound, rig, () => setState("done"))(m), [first, developSeconds, sound]);
  const close = React.useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    rig.current?.live(null);
  }, []);
  React.useEffect(() => close, [close]);

  const shoot = async () => {
    if (state === "developing") return;
    setState("developing");
    if (camera === "on" && video.current?.videoWidth) {
      const v = video.current, size = Math.min(v.videoWidth, v.videoHeight);
      const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size }), ctx = canvas.getContext("2d")!;
      // Mirrored, as people expect to see themselves.
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(v, (size - v.videoWidth) / 2, (size - v.videoHeight) / 2);
      setCaption("You, just now");
      rig.current?.shoot({ image: canvas, width: size, height: size, caption: "You, just now" });
      onPhoto?.(canvas.toDataURL("image/png"));
      return;
    }
    const photo = photos[next % photos.length];
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = photo.src;
    try {
      await image.decode();
    } catch {
      return setState("ready");
    }
    setNext(next + 1);
    setCaption(photo.caption ?? "");
    rig.current?.shoot({ image, width: image.naturalWidth, height: image.naturalHeight, caption: photo.caption ?? "" });
    onPhoto?.(photo.src);
  };
  const toggleCamera = async () => {
    if (camera === "on") {
      close();
      return setCamera("off");
    }
    setCamera("asking");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      video.current!.srcObject = stream.current;
      await video.current!.play();
      rig.current?.live(video.current);
      setCamera("on");
    } catch {
      setCamera("blocked");
    }
  };
  const drag = React.useRef<number | null>(null);

  return (
    <div className={cn("mx-auto flex w-full max-w-3xl flex-col items-center gap-3", className)}>
      <Machine label="Instant camera" setup={setup} view={VIEW} className="aspect-[74/50] w-full">
        <Spot name="shutter" label="Take a photo" aria-disabled={state === "developing"} className="rounded-full" onClick={shoot} />
        {state === "developing" && (
          <Spot
            name="photo"
            label="Shake the photo"
            className="cursor-grab active:cursor-grabbing"
            onClick={() => rig.current?.shake(0.6)}
            onPointerDown={(e) => {
              drag.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current === null) return;
              rig.current?.shake(Math.abs(e.clientX - drag.current) / 160);
              drag.current = e.clientX;
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          />
        )}
      </Machine>
      <video ref={video} muted playsInline className="hidden" />
      <div className="flex min-h-16 flex-col items-center gap-2 text-center">
        <p aria-live="polite" className="text-sm text-muted">
          {state === "developing" ? "Developing. Shake it to hurry it up." : state === "done" ? caption || "Done." : "Press the shutter."}
        </p>
        {webcam && (
          <button
            type="button"
            onClick={toggleCamera}
            disabled={camera === "asking"}
            className="min-h-10 cursor-pointer rounded-control border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-60"
          >
            {camera === "on" ? "Stop using my camera" : camera === "asking" ? "Waiting for permission" : "Use my camera"}
          </button>
        )}
        {camera === "blocked" && <p role="alert" className="text-sm text-muted">No camera to use here, so it will print sample photos.</p>}
      </div>
    </div>
  );
}
