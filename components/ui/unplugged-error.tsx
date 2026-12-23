"use client";
/**
 * UnpluggedError: a server error page where the power cable has come out. Drag the plug back into the wall and the number flickers to life, sparks fly and your retry runs. A button does the same.
 *
 * Use when: a request, page or connection failed and trying again might well fix it, like a 500, a timeout or a lost connection.
 *
 * Usage:
 * ```tsx
 * <UnpluggedError onReconnect={() => router.refresh()} title="We came unplugged" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneSetup } from "@/lib/scene";

export type UnpluggedErrorProps = {
  /** Unlit while unplugged. */
  code?: string;
  /** Lit once the plug is in. */
  connectedCode?: string;
  title?: string;
  description?: string;
  connectedTitle?: string;
  connectedDescription?: string;
  /** Runs when the plug goes in. Return a promise that rejects and the plug pops out again. */
  onReconnect?: () => void | Promise<unknown>;
  retryLabel?: string;
  /** Shown in place of the retry button once connected. */
  children?: React.ReactNode;
  className?: string;
};

type Dot = { x: number; y: number; px: number; py: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; long: number };

const DOTS = 30;
const GRAVITY = 1700;

function createCable() {
  let redraw = () => {};
  let connect = () => {};
  let grip: HTMLElement | null = null;
  let mode: "loose" | "held" | "going" | "in" = "loose";
  const dots: Dot[] = [];
  const sparks: Spark[] = [];
  const random = seeded(11);
  const hand = { x: 0, y: 0 };
  let size = { width: 0, height: 0 };
  let floor = 0;
  let step = 0;
  /** The cable comes in from off stage, high on the left, and more of it is pulled in when needed. */
  let anchor = -20;
  let home = -20;
  let angle = 0;
  let since = 100;
  let next = 1.2;
  let going = 0;
  let from = { x: 0, y: 0 };

  const socket = () => ({ x: size.width - 58, y: floor - 74 });
  const plug = () => dots[DOTS - 1];
  const burst = (x: number, y: number, count: number, power: number) => {
    for (let i = 0; i < count; i++) {
      const a = Math.PI + (random() - 0.5) * 2.6;
      const v = (90 + random() * 330) * power;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130 * power, life: 0.35 + random() * 0.5, long: 0.02 + random() * 0.02 });
    }
  };
  const lay = (width: number, height: number) => {
    size = { width, height };
    floor = height - 34;
    const reach = Math.min(width * 0.56, 620);
    const long = Math.max(reach, width - 58) * 1.08 + 90;
    step = long / (DOTS - 1);
    home = Math.min(-20, reach - long + 26);
    anchor = mode === "in" ? -20 : home;
    dots.length = 0;
    const end = mode === "in" ? socket() : { x: reach, y: floor - 9 };
    for (let i = 0; i < DOTS; i++) {
      const t = i / (DOTS - 1);
      const x = anchor + (end.x - anchor) * t;
      const y = Math.min(floor - 6, floor - 6 + (end.y - floor + 6) * t ** 5 - 120 * (1 - t) ** 4);
      dots.push({ x, y, px: x, py: y });
    }
    // Let it fall into place before anyone sees it.
    for (let i = 0; i < 240; i++) simulate(1 / 60);
  };
  const plugIn = () => {
    mode = "in";
    since = 0;
    const at = socket();
    burst(at.x - 4, at.y, 46, 1.15);
    connect();
  };

  function simulate(dt: number) {
    const last = plug();
    const goal = socket();
    for (const d of dots) {
      const [vx, vy] = [(d.x - d.px) * 0.985, (d.y - d.py) * 0.985];
      d.px = d.x;
      d.py = d.y;
      const rub = d.y > floor - 7 ? 0.6 : 1;
      d.x += vx * rub;
      d.y += vy + GRAVITY * dt * dt;
    }
    if (mode === "held") Object.assign(last, { x: hand.x, y: Math.min(hand.y, floor - 9) });
    if (mode === "going") {
      going = Math.min(1, going + dt / 0.75);
      const t = going < 0.5 ? 4 * going ** 3 : 1 - (-2 * going + 2) ** 3 / 2;
      last.x = from.x + (goal.x - from.x) * t;
      last.y = from.y + (goal.y - from.y) * t - Math.sin(t * Math.PI) * 34;
      if (going === 1) plugIn();
    }
    if (mode === "in") Object.assign(last, goal);
    if (mode !== "loose") anchor = damp(anchor, clamp(last.x - step * (DOTS - 1) * 0.955, home, -20), 9, dt);
    const fixed = mode !== "loose";
    for (let k = 0; k < 26; k++) {
      Object.assign(dots[0], { x: anchor, y: floor - 126 });
      for (let i = 0; i < DOTS - 1; i++) {
        const [a, b] = [dots[i], dots[i + 1]];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const far = Math.hypot(dx, dy) || 1;
        // Slack is fine, stretch is not.
        const pull = (far - step) / far / 2;
        if (far > step || i > 0) {
          const [ga, gb] = [i === 0 ? 0 : 1, fixed && i === DOTS - 2 ? 0 : 1];
          const share = ga + gb ? 2 / (ga + gb) : 0;
          a.x += dx * pull * ga * share;
          a.y += dy * pull * ga * share;
          b.x -= dx * pull * gb * share;
          b.y -= dy * pull * gb * share;
        }
      }
      // The cable leaves the plug straight, and doesn't fold sharply anywhere.
      for (let i = 1; i < DOTS - 1; i++) {
        const [a, b, c] = [dots[i - 1], dots[i], dots[i + 1]];
        const stiff = 0.045;
        b.x += ((a.x + c.x) / 2 - b.x) * stiff;
        b.y += ((a.y + c.y) / 2 - b.y) * stiff;
      }
      for (const d of dots) if (d.y > floor - 6) d.y = floor - 6;
      last.y = Math.min(last.y, floor - 9);
    }
    const back = dots[DOTS - 4];
    const near = mode === "in" || mode === "going" ? 1 : clamp(1 - Math.hypot(goal.x - last.x, goal.y - last.y) / 150);
    const lie = last.y > floor - 14 ? 0.85 : 0;
    const natural = Math.atan2(last.y - back.y, last.x - back.x);
    // It turns to face the socket as it gets close.
    const to = clamp(natural, -1.35, 1.35) * (1 - Math.max(near, lie));
    angle = damp(angle, to, 16, dt);
  }

  const setup: SceneSetup = (canvas, _root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    return {
      draw(f) {
        if (size.width !== f.width || size.height !== f.height) lay(f.width, f.height);
        if (f.still) {
          if (mode === "going") {
            going = 1;
            plugIn();
          }
          sparks.length = 0;
          for (let i = 0; i < 60; i++) simulate(1 / 60);
          angle = mode === "in" || mode === "loose" ? 0 : angle;
        } else {
          for (let left = f.dt; left > 0.0001; left -= 1 / 120) simulate(Math.min(left, 1 / 120));
          since += f.dt;
          next -= f.dt;
          if (next < 0 && mode !== "in") {
            // A loose live wire spits now and then.
            const p = plug();
            burst(p.x + 26 * Math.cos(angle), p.y + 26 * Math.sin(angle), 7, 0.45);
            next = 1.6 + random() * 2.2;
          }
        }
        begin2d(ctx, f);
        const { foreground, background, surface, accent, muted } = f.colors;
        const goal = socket();
        const live = mode === "in";
        const glow = live ? (f.still ? 1 : clamp(since * 3)) : 0;

        // Floor and wall.
        ctx.fillStyle = mix(background, foreground, 0.05).css;
        ctx.fillRect(0, floor, f.width, f.height - floor);
        ctx.fillStyle = mix(background, foreground, 0.09).css;
        ctx.fillRect(f.width - 34, 0, 34, f.height);
        ctx.fillStyle = alpha(foreground, 0.16);
        ctx.fillRect(0, floor, f.width - 34, 1.5);
        ctx.fillRect(f.width - 34, 0, 1.5, floor + 1.5);
        if (glow > 0) {
          const light = ctx.createRadialGradient(goal.x, goal.y, 0, goal.x, goal.y, 210);
          light.addColorStop(0, alpha(accent, 0.34 * glow));
          light.addColorStop(1, alpha(accent, 0));
          ctx.fillStyle = light;
          ctx.fillRect(0, 0, f.width, f.height);
        }

        const path = () => {
          ctx.beginPath();
          ctx.moveTo(dots[0].x, dots[0].y);
          for (let i = 1; i < DOTS - 1; i++) ctx.quadraticCurveTo(dots[i].x, dots[i].y, (dots[i].x + dots[i + 1].x) / 2, (dots[i].y + dots[i + 1].y) / 2);
          const p = plug();
          ctx.lineTo(p.x - Math.cos(angle) * 34, p.y - Math.sin(angle) * 34);
        };
        ctx.lineCap = ctx.lineJoin = "round";
        // Shadow on the floor, fainter where the cable is lifted.
        ctx.lineCap = "butt";
        for (let i = 0; i < DOTS - 1; i++) {
          const lift = clamp((floor - dots[i].y) / 160);
          ctx.strokeStyle = `rgb(0 0 0 / ${(0.2 * (1 - lift) ** 2).toFixed(3)})`;
          ctx.lineWidth = 6 + lift * 8;
          ctx.beginPath();
          ctx.moveTo(dots[i].x, floor + 3);
          ctx.lineTo(dots[i + 1].x, floor + 3);
          ctx.stroke();
        }
        ctx.lineCap = "round";
        const skin = mix(foreground, background, 0.12);
        for (const [wide, color, shift] of [[11, mix(skin, { css: "", rgb: [0, 0, 0] }, 0.35).css, 0], [8.5, skin.css, -0.6], [2, "rgb(255 255 255 / 0.32)", -2.6]] as const) {
          ctx.save();
          ctx.translate(0, shift);
          ctx.strokeStyle = color;
          ctx.lineWidth = wide;
          path();
          ctx.stroke();
          ctx.restore();
        }
        // Power runs back along the cable.
        if (live && !f.still && since < 2.4) {
          const length = step * (DOTS - 1);
          for (let k = 0; k < 4; k++) {
            const head = ((since - 0.08 - k * 0.3) / 0.8) * length;
            if (head < 0 || head > length + 90) continue;
            ctx.setLineDash([70, length * 2]);
            ctx.lineDashOffset = -(length - head);
            for (const [wide, a] of [[16, 0.25], [7, 0.8], [2.5, 1]]) {
              ctx.strokeStyle = wide === 2.5 ? "#fff" : alpha(accent, a);
              ctx.lineWidth = wide;
              path();
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }
        }

        // The plug, pointing right.
        const p = plug();
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        const shine = ctx.createLinearGradient(0, -7, 0, 9);
        shine.addColorStop(0, "#f4f4f5");
        shine.addColorStop(0.5, "#a9abb0");
        shine.addColorStop(1, "#6a6c72");
        ctx.fillStyle = shine;
        for (const y of [-9, 4]) {
          ctx.beginPath();
          ctx.roundRect(4, y, 23, 5, [0, 2, 2, 0]);
          ctx.fill();
        }
        const shell = ctx.createLinearGradient(0, -18, 0, 18);
        const lit = mix(accent, { css: "", rgb: [1, 1, 1] }, 0.3);
        shell.addColorStop(0, lit.css);
        shell.addColorStop(0.35, accent.css);
        shell.addColorStop(1, mix(accent, { css: "", rgb: [0, 0, 0] }, 0.35).css);
        ctx.fillStyle = shell;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.roundRect(-42 + i * 5.5, -6 - i * 0.9, 3.6, 12 + i * 1.8, 1.6);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(-20, -9);
        ctx.bezierCurveTo(-13, -10, -13, -18, -5, -18);
        ctx.lineTo(3, -18);
        ctx.quadraticCurveTo(7, -18, 7, -14);
        ctx.lineTo(7, 14);
        ctx.quadraticCurveTo(7, 18, 3, 18);
        ctx.lineTo(-5, 18);
        ctx.bezierCurveTo(-13, 18, -13, 10, -20, 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgb(255 255 255 / 0.35)";
        ctx.beginPath();
        ctx.roundRect(-7, -14.5, 11, 3, 1.5);
        ctx.fill();
        ctx.restore();

        // The outlet, over the pins once they are in.
        const face = f.width - 50;
        ctx.fillStyle = "rgb(0 0 0 / 0.18)";
        ctx.beginPath();
        ctx.roundRect(face + 3, goal.y - 33, 20, 74, 5);
        ctx.fill();
        const plate = ctx.createLinearGradient(face, 0, face + 18, 0);
        plate.addColorStop(0, mix(surface, foreground, 0.03).css);
        plate.addColorStop(1, mix(surface, foreground, 0.22).css);
        ctx.fillStyle = plate;
        ctx.strokeStyle = alpha(foreground, 0.3);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(face, goal.y - 37, 17, 74, [6, 2, 2, 6]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = alpha(foreground, 0.75);
        for (const y of [-9.5, 3.5]) {
          ctx.beginPath();
          ctx.roundRect(face - 0.5, goal.y + y, 5, 6, 1.5);
          ctx.fill();
        }
        ctx.fillStyle = live ? accent.css : muted.css;
        if (live) Object.assign(ctx, { shadowColor: accent.css, shadowBlur: 14 * f.dpr });
        ctx.beginPath();
        ctx.arc(face + 9, goal.y - 25, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life -= f.dt;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          s.vy += 900 * f.dt;
          s.x += s.vx * f.dt;
          s.y += s.vy * f.dt;
          if (s.y > floor) {
            s.y = floor;
            s.vy *= -0.45;
          }
          ctx.globalAlpha = clamp(s.life * 4);
          for (const [wide, color] of [[3.4, accent.css], [1.4, "#fff"]] as const) {
            ctx.strokeStyle = color;
            ctx.lineWidth = wide;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x - s.vx * s.long, s.y - s.vy * s.long);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        if (grip) grip.style.transform = `translate(${p.x - 48}px, ${p.y - 32}px)`;
      },
    };
  };

  return {
    setup,
    /** The element people grab. It rides along with the plug. */
    hold: (el: HTMLElement | null) => {
      grip = el;
    },
    onConnect(fn: () => void) {
      connect = fn;
    },
    grab(x: number, y: number) {
      if (mode === "in") return;
      mode = "held";
      Object.assign(hand, { x, y });
      redraw();
    },
    drag(x: number, y: number) {
      if (mode !== "held") return;
      Object.assign(hand, { x, y });
      const at = socket();
      if (Math.hypot(at.x - x, at.y - y) < 42) plugIn();
      redraw();
    },
    drop() {
      if (mode === "held") mode = "loose";
      redraw();
    },
    go() {
      if (mode === "in" || mode === "going") return;
      from = { x: plug()?.x ?? 0, y: plug()?.y ?? 0 };
      going = 0;
      mode = "going";
      redraw();
    },
    pull() {
      if (mode !== "in") return;
      mode = "loose";
      const p = plug();
      if (p) p.px = p.x + 9;
      redraw();
    },
  };
}

export function UnpluggedError({
  code = "500",
  connectedCode = "200",
  title = "We came unplugged",
  description = "Something on our side lost power. Put the plug back in and we'll try that again.",
  connectedTitle = "Back in business",
  connectedDescription = "Everything is running again. Thanks for the hand.",
  onReconnect,
  retryLabel = "Plug it back in",
  children,
  className,
}: UnpluggedErrorProps) {
  const [cable] = React.useState(createCable);
  const [on, setOn] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const grip = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => cable.hold(grip.current), [cable]);
  React.useEffect(() => {
    cable.onConnect(() => {
      setOn(true);
      Promise.resolve(onReconnect?.()).catch(() => {
        cable.pull();
        setOn(false);
      });
    });
  }, [cable, onReconnect]);

  const spot = (e: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top] as const;
  };
  const shown = on ? connectedCode : code;

  return (
    <div ref={root} className={cn("@container relative w-full bg-background text-foreground", className)}>
      <style href="sd-unplugged-error" precedence="default">{`
        @keyframes sd-power-on { 0%, 9%, 20%, 34%, 37% { opacity: 0.12; } 4%, 13%, 26%, 45%, 100% { opacity: 1; } }
      `}</style>
      <Scene setup={cable.setup} className="min-h-[36rem] w-full rounded-none">
        <div className="flex flex-col items-center px-12 pt-10 pb-48 text-center">
          <p className="sr-only">{on ? "Connected" : `Error ${code}`}</p>
          <div aria-hidden className="display relative text-[min(38cqw,13rem)] leading-none tabular-nums select-none">
            {/* Glass tubes, then the light in them. */}
            <span data-code={shown} className="block text-background [paint-order:stroke_fill] [-webkit-text-stroke:4px_color-mix(in_oklab,var(--foreground)_30%,var(--background))] before:content-[attr(data-code)]" />
            {on && (
              <span
                data-code={shown}
                className="absolute inset-0 block text-accent [text-shadow:0_0_0.06em_color-mix(in_oklab,var(--accent)_60%,transparent),0_0_0.35em_color-mix(in_oklab,var(--accent)_55%,transparent)] before:content-[attr(data-code)] motion-reduce:animate-none!"
                style={{ animation: "sd-power-on 900ms linear both" }}
              />
            )}
          </div>
          <div role="status" className="mt-5 max-w-md">
            <h2 className="text-2xl font-semibold tracking-tight text-balance">{on ? connectedTitle : title}</h2>
            <p className="mt-2 text-pretty text-muted">{on ? connectedDescription : description}</p>
          </div>
          <div className="mt-6 flex min-h-11 flex-wrap justify-center gap-3">
            {on ? (
              children
            ) : (
              <button
                type="button"
                onClick={() => cable.go()}
                className="inline-flex h-11 cursor-pointer items-center rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {retryLabel}
              </button>
            )}
          </div>
        </div>
        {/* What the pointer holds. The button above does the same for everyone else. */}
        <div
          ref={grip}
          aria-hidden
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            cable.grab(...spot(e));
          }}
          onPointerMove={(e) => cable.drag(...spot(e))}
          onPointerUp={() => cable.drop()}
          onPointerCancel={() => cable.drop()}
          className={cn("absolute top-0 left-0 z-10 h-16 w-24 touch-none", on ? "pointer-events-none" : "cursor-grab active:cursor-grabbing")}
        />
      </Scene>
    </div>
  );
}
