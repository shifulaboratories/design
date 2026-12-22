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

/** Land on a 240 by 120 grid from the north pole down, as run lengths: sea, land, sea… (Natural Earth, public domain). */
const LAND =
  "XW1CDFc3I1Q16bOH3X1J11125C4S4Z83212C1X4L6XH7YQ231A2375X2N221XL3YN227331118814SXJ7FGG4XT522B9GPXH3IHYJA1223131612EMXI3826X075X52K229442CBMV3G3731XL121DCG3A2A254C9LRAI32XT6189X152742354AEX0F9127131Y99XK776DX0E13311G1Y7122121XL1D26181X81B1YT615XH226697C4H81Z8BXG613331C5X082Z9BXFB5F3X093YP47H6117UB622XD94YN42Q3DRBAX52A35YEB4N3HU7AX5362133YEC4N1LX02FX0212633YGD4XB12V2GV2133YR1183XGV1GV1241YU81XIXD12X222YT11XS11X744X0Z2XUX84211X1YV11XUXBX7L22173XP21XUX612X992931263XP33XSX4X985237852XM53XTX4X9863261D3XJ61XVX2XB65231232F2XD1482XVX0XC691422F3XB4371Y1UXD526218XV3253Y1UXFBHXO4225Y4RXFCHXO74Y7OXGG427XQ61YAOXFJ1Y4YI11C2151XFX72XGYI119A2XCXA1XFYK118A2XBX11A4XAYL127XNX12A127X2YN126A1XBX32D7X021YP56143X8X41E6E1EYU64362X7X42C9A4921Z0713712311X1X42BA87811Z48XGX529C68892YT117XDX527E5911781Z26XCX714H4B872Z43XCX9K4B21571Z5264X3X823G3D124A1Z324BVXBH2C141ZH31CVXBH111C1F2Z8DVX9K2C1F1Z8HT63TX012282ZDIX8QX021273ZCJX8PX2455ZCKX7NX5337111121Z4NX5MX72453152Z1PX3LX8335127213YSSX1KX93512321112751YKUX0IXB2A19622YLVVIXD4H6YPUX0HXF41112A412YPSX1IXN1F2YORX2Ib2QX2I51XM432YTPX2J52XI11532OXCQOX2J33XI833YVMX2I34XHFZ0LX2G54XGHYVKX4E64XEKYUKX4F53XDNA1YIJX5F53XCPYSFXAD62XDQYRFXACXLRYQGXACXMQYQFXCAXNQYQEXE8XPPYQDXF7XQ83EYQDXF6XR58BYRAZK1D8F1YBBa37G1YAAa55H3Y88aT2Y97aA3G1YA7aC2F2YB6aR3YB5aS3YC6d96YR1aF5dB461d64dD4Xj41dC1dD3YB6J18C2GZ22Y7I7XFYS6XJ1136Q3XQYJ9X211XJ2Y2XP541B116UZSX3G7RUZRUXNSZSQXNTa2M22XLJ45a7VXI53479ZVUXU6aFUcN9114441cQ12sI";
const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-";

/** Evenly spaced points on the globe that fall on land. */
function landDots(count: number): Vec[] {
  const grid = new Uint8Array(240 * 120);
  let at = 0;
  let run = 0;
  let land = 0;
  for (const c of LAND) {
    const d = DIGITS.indexOf(c);
    run = run * 32 + (d & 31);
    if (d > 31) continue;
    grid.fill(land, at, at + run);
    at += run;
    land ^= 1;
    run = 0;
  }
  const dots: Vec[] = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const lng = (i * 2.399963229728653) % (Math.PI * 2);
    const row = Math.min(119, Math.floor((Math.acos(y) / Math.PI) * 120));
    const col = Math.floor(((lng / (Math.PI * 2) + 0.5) % 1) * 240);
    if (!grid[row * 240 + col]) continue;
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
