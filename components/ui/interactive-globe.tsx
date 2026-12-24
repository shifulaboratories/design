"use client";
/**
 * InteractiveGlobe: a dotted globe you can spin, with arcs of light travelling between cities.
 *
 * Use when: a page should show reach, like offices, customers, regions or shipping routes.
 *
 * Usage:
 * ```tsx
 * <InteractiveGlobe
 *   cities={[
 *     { name: "New York", lat: 40.7, lng: -74 },
 *     { name: "London", lat: 51.5, lng: -0.1 },
 *   ]}
 *   arcs={[{ from: "New York", to: "London" }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { createLand } from "@/lib/land";
import { Scene, alpha, begin2d, drawLabel, rotate, type SceneSetup } from "@/lib/scene";

export type GlobeCity = { name: string; /** Degrees north. */ lat: number; /** Degrees east. */ lng: number };
export type GlobeArc = { /** City name. */ from: string; /** City name. */ to: string };

export type InteractiveGlobeProps = {
  cities: GlobeCity[];
  /** Connections between cities, by name. */
  arcs?: GlobeArc[];
  /** The point facing the viewer at first. */
  center?: { lat: number; lng: number };
  /** Idle turn, in radians per second. 0 holds it still until someone drags. */
  spin?: number;
  /** Show city names on the near side. */
  labels?: boolean;
  /** What the globe shows, for screen readers. */
  label?: string;
  className?: string;
};

type Vec = [number, number, number];

/** Evenly spaced points on the globe that fall on land. */
function landDots(count: number): Vec[] {
  const land = createLand();
  const dots: Vec[] = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const lng = (i * 2.399963229728653) % (Math.PI * 2);
    if (!land(90 - (Math.acos(y) * 180) / Math.PI, (lng * 180) / Math.PI)) continue;
    const r = Math.sqrt(1 - y * y);
    dots.push([r * Math.sin(lng), y, r * Math.cos(lng)]);
  }
  return dots;
}

const toVec = (lat: number, lng: number): Vec => {
  const a = (lat * Math.PI) / 180;
  const b = (lng * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
};

const STEPS = 48;

/** Points along the great circle between two cities, lifted off the surface. */
function arcPoints(a: Vec, b: Vec): Vec[] {
  const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const sin = Math.sin(angle) || 1;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const p = Math.sin((1 - t) * angle) / sin;
    const q = Math.sin(t * angle) / sin;
    const lift = 1 + Math.sin(t * Math.PI) * (0.04 + angle * 0.16);
    return a.map((v, k) => (v * p + b[k] * q) * lift) as Vec;
  });
}

const globe =
  (cities: GlobeCity[], links: GlobeArc[], labels: boolean): SceneSetup =>
  (canvas) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const dots = landDots(18000);
    const spots = cities.map((c) => ({ name: c.name, at: toVec(c.lat, c.lng) }));
    const arcs = links.flatMap(({ from, to }, i) => {
      const a = spots.find((s) => s.name === from);
      const b = spots.find((s) => s.name === to);
      return a && b ? [{ points: arcPoints(a.at, b.at), to: b, offset: (i * 0.37) % 1, pace: 0.24 + (i % 3) * 0.04 }] : [];
    });

    return {
      draw(f) {
        begin2d(ctx, f);
        const { accent, foreground, surface, background, border } = f.colors;
        const cx = f.width / 2;
        const cy = f.height / 2;
        const R = Math.min(f.width, f.height) * 0.41;
        const at = (p: Vec) => rotate(p[0], p[1], p[2], f.yaw, f.pitch);
        /** The globe hides anything behind its disc. */
        const hidden = (p: Vec) => p[2] < 0 && p[0] * p[0] + p[1] * p[1] < 1;

        const halo = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.22);
        halo.addColorStop(0, alpha(accent, 0.28));
        halo.addColorStop(0.35, alpha(accent, 0.09));
        halo.addColorStop(1, alpha(accent, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, f.width, f.height);

        const body = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.5, R * 0.1, cx, cy, R);
        body.addColorStop(0, surface.css);
        body.addColorStop(1, background.css);
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.strokeStyle = border.css;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Land, grouped by depth so each group is one fill.
        const bands = 5;
        const paths = Array.from({ length: bands }, () => new Path2D());
        const size = Math.max(0.9, R / 170);
        for (const d of dots) {
          const [x, y, z] = at(d);
          if (z <= 0.02) continue;
          const s = size * (0.6 + z * 0.75);
          paths[Math.min(bands - 1, Math.floor(z * bands))].rect(cx + x * R - s / 2, cy - y * R - s / 2, s, s);
        }
        paths.forEach((path, i) => {
          ctx.fillStyle = alpha(foreground, 0.24 + (i / (bands - 1)) * 0.56);
          ctx.fill(path);
        });

        ctx.lineCap = "round";
        for (const arc of arcs) {
          const pts = arc.points.map(at);
          ctx.beginPath();
          for (let i = 0; i < STEPS; i++) {
            if (hidden(pts[i]) || hidden(pts[i + 1])) continue;
            ctx.moveTo(cx + pts[i][0] * R, cy - pts[i][1] * R);
            ctx.lineTo(cx + pts[i + 1][0] * R, cy - pts[i + 1][1] * R);
          }
          ctx.strokeStyle = alpha(accent, 0.32);
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // The light: a bright head with a fading tail, then a ripple where it lands.
          const cycle = (f.time * arc.pace + arc.offset) % 1;
          const head = Math.min(1, cycle / 0.7) * (STEPS + 14);
          for (let i = Math.max(0, Math.floor(head) - 14); i < Math.min(STEPS, head); i++) {
            if (hidden(pts[i]) || hidden(pts[i + 1])) continue;
            const glow = 1 - (head - i) / 15;
            ctx.beginPath();
            ctx.moveTo(cx + pts[i][0] * R, cy - pts[i][1] * R);
            ctx.lineTo(cx + pts[i + 1][0] * R, cy - pts[i + 1][1] * R);
            ctx.strokeStyle = alpha(accent, glow);
            ctx.lineWidth = 1.25 + glow * 1.75;
            ctx.stroke();
          }
          const land = (cycle - 0.55) / 0.45;
          const [x, y, z] = at(arc.to.at);
          if (land > 0 && z > 0.05) {
            ctx.beginPath();
            ctx.arc(cx + x * R, cy - y * R, 4 + land * 16, 0, Math.PI * 2);
            ctx.strokeStyle = alpha(accent, (1 - land) * 0.7 * Math.min(1, z * 3));
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        const near = spots.map((s) => ({ ...s, p: at(s.at) })).filter((s) => s.p[2] > 0.03);
        for (const { p } of near) {
          ctx.beginPath();
          ctx.arc(cx + p[0] * R, cy - p[1] * R, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = accent.css;
          ctx.fill();
          ctx.strokeStyle = background.css;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (!labels) return;
        // Nearest first; a label that would cover another is left out.
        const taken: { left: number; top: number; right: number; bottom: number }[] = [];
        for (const { name, p } of near.sort((a, b) => b.p[2] - a.p[2])) {
          const x = cx + p[0] * R;
          const y = cy - p[1] * R - 8;
          const half = name.length * 3.6 + 10;
          if (p[2] < 0.25 || taken.some((t) => x - half < t.right && x + half > t.left && y - 26 < t.bottom && y > t.top)) continue;
          taken.push(drawLabel(ctx, f, name, x, y, Math.min(1, (p[2] - 0.25) * 5)));
        }
      },
    };
  };

export function InteractiveGlobe({
  cities,
  arcs = [],
  center = { lat: 28, lng: -40 },
  spin = 0.12,
  labels = true,
  label = "Globe. Drag or use the arrow keys to turn it.",
  className,
}: InteractiveGlobeProps) {
  // Keyed by content, so passing the same data again doesn't restart the globe.
  const data = JSON.stringify([cities, arcs, labels]);
  const setup = React.useMemo(() => globe(...(JSON.parse(data) as [GlobeCity[], GlobeArc[], boolean])), [data]);
  return (
    <Scene
      label={label}
      setup={setup}
      drag
      spin={spin}
      yaw={(-center.lng * Math.PI) / 180}
      maxPitch={0.9}
      pitch={(center.lat * Math.PI) / 180}
      className={cn("aspect-square w-full max-w-xl", className)}
    >
      <ul className="sr-only">
        {arcs.length
          ? arcs.map((a) => <li key={`${a.from}-${a.to}`}>{`${a.from} to ${a.to}`}</li>)
          : cities.map((c) => <li key={c.name}>{c.name}</li>)}
      </ul>
    </Scene>
  );
}
