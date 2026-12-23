"use client";
/**
 * StarTunnel: a tunnel of stars that drifts on its own and surges forward as you scroll. The cursor steers it.
 *
 * Use when: a launch page or story section should feel like travelling through it.
 *
 * Usage:
 * ```tsx
 * <StarTunnel className="h-screen">
 *   <h2 className="display text-5xl">Next stop, launch day</h2>
 * </StarTunnel>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, alpha, begin2d, mix, seeded, type SceneSetup } from "@/lib/scene";

export type StarTunnelProps = {
  /** How many stars. */
  count?: number;
  /** Drift when nobody is scrolling, 1 is normal. 0 moves only on scroll. */
  drift?: number;
  /** How strongly scrolling pushes forward, 1 is normal. */
  boost?: number;
  /** Faint rings that mark the tunnel walls. */
  rings?: boolean;
  /** Content in the middle of the tunnel. */
  children?: React.ReactNode;
  className?: string;
};

const RINGS = 9;

const tunnel =
  (count: number, drift: number, boost: number, rings: boolean): SceneSetup =>
  (canvas, root) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const random = seeded(7);
    const stars = Array.from({ length: count }, () => ({
      angle: random() * Math.PI * 2,
      out: 0.32 + random() ** 0.7 * 1.25,
      z: random(),
      warm: random() < 0.22,
      size: 0.5 + random() * 1.1,
    }));
    let travelled = 0;
    let speed = drift * 0.06;
    let push = 0;

    // The page or any scrolling box around the tunnel moves it.
    const seen = new WeakMap<EventTarget, number>();
    const top = (t: Element | Document) => (t instanceof Document ? window.scrollY : t.scrollTop);
    const onScroll = (e: Event) => {
      const from = e.target;
      if (!(from instanceof Element || from instanceof Document) || !from.contains(root)) return;
      push += (top(from) - (seen.get(from) ?? top(from))) * 0.0011 * boost;
      seen.set(from, top(from));
    };
    for (let el: Element | null = root.parentElement; el; el = el.parentElement) seen.set(el, el.scrollTop);
    seen.set(document, window.scrollY);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });

    return {
      draw(f) {
        begin2d(ctx, f);
        const { foreground, accent } = f.colors;
        if (f.still) push = 0;
        else {
          const step = push * (1 - Math.exp(-f.dt * 7));
          push -= step;
          const now = f.dt ? drift * 0.06 + step / f.dt : 0;
          speed += (now - speed) * (1 - Math.exp(-f.dt * 10));
          travelled += speed * f.dt;
        }
        const pace = f.still ? 0.35 : Math.min(3, Math.abs(speed));
        const over = f.still ? 0 : f.pointer.over;
        // The far end leans towards the cursor; the near end stays put.
        const bendX = (f.pointer.x - f.width / 2) * 0.32 * over;
        const bendY = (f.pointer.y - f.height / 2) * 0.32 * over;
        const lens = Math.max(f.width, f.height) * 0.3;
        const project = (angle: number, out: number, z: number) => {
          const d = 0.12 + z * 3;
          const far = z * z;
          const turn = angle + z * 0.7 + travelled * 0.25;
          return [f.width / 2 + bendX * far + (Math.cos(turn) * out * lens) / d, f.height / 2 + bendY * far + (Math.sin(turn) * out * lens) / d] as const;
        };
        const wrap = (z: number) => ((z % 1) + 1) % 1;

        if (rings)
          for (let i = 0; i < RINGS; i++) {
            const z = wrap(i / RINGS - travelled);
            const fade = Math.min(1, z * 5) * (1 - z);
            ctx.beginPath();
            for (let k = 0; k <= 48; k++) {
              const [x, y] = project((k / 48) * Math.PI * 2, 1.05, z);
              if (k) ctx.lineTo(x, y);
              else ctx.moveTo(x, y);
            }
            ctx.strokeStyle = alpha(accent, fade * (0.16 + Math.min(0.3, pace * 0.2)));
            ctx.lineWidth = 1;
            ctx.stroke();
          }

        ctx.lineCap = "round";
        const hot = mix(foreground, accent, 0.9);
        const tail = 0.012 + pace * 0.05;
        for (const s of stars) {
          const z = wrap(s.z - travelled);
          const [x, y] = project(s.angle, s.out, z);
          if (x < -80 || y < -80 || x > f.width + 80 || y > f.height + 80) continue;
          const [x2, y2] = project(s.angle, s.out, Math.min(1, z + tail * (0.4 + z)));
          // A clear eye in the middle keeps text readable.
          const eye = Math.min(1, Math.max(0, Math.hypot((x - f.width / 2) / (f.width * 0.24), (y - f.height / 2) / (f.height * 0.24)) - 0.45));
          // Fade in from the far end, and out just before the viewer.
          ctx.strokeStyle = alpha(s.warm ? hot : foreground, Math.min(1, (1 - z) * 2.2) * Math.min(1, z * 9) * eye * 0.9);
          ctx.lineWidth = Math.min(3.6, (s.size * 1.2) / (0.35 + z * 1.6));
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x2 + 0.01, y2);
          ctx.stroke();
        }
      },
      dispose: () => document.removeEventListener("scroll", onScroll, { capture: true }),
    };
  };

export function StarTunnel({ count = 700, drift = 1, boost = 1, rings = true, children, className }: StarTunnelProps) {
  const setup = React.useMemo(() => tunnel(count, drift, boost, rings), [count, drift, boost, rings]);
  return (
    <Scene setup={setup} className={cn("grid h-[30rem] w-full place-items-center bg-background", className)}>
      {children && <div className="relative flex max-w-xl flex-col items-center gap-4 px-6 text-center">{children}</div>}
    </Scene>
  );
}
