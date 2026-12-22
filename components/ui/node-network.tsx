"use client";
/**
 * NodeNetwork: a 3D graph you can turn, with signals running along its links. Point at a node to light up what it touches.
 *
 * Use when: showing how accounts, services, topics or people connect, on a page or in a product.
 *
 * Usage:
 * ```tsx
 * <NodeNetwork
 *   nodes={[{ id: "crm", label: "CRM", size: 2 }, { id: "email", label: "Email" }]}
 *   links={[["crm", "email"]]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, alpha, begin2d, drawLabel, mix, rotate, seeded, type SceneSetup } from "@/lib/scene";

export type NetworkNode = {
  id: string;
  /** Shown next to the node. Nodes without one are plain dots. */
  label?: string;
  /** Relative size. Defaults to 1. */
  size?: number;
};

export type NodeNetworkProps = {
  nodes: NetworkNode[];
  /** Pairs of node ids. */
  links: [string, string][];
  /** Idle turn, in radians per second. */
  spin?: number;
  /** Lights that run along the links. */
  signals?: boolean;
  /** What the network shows, for screen readers. */
  label?: string;
  className?: string;
};

/** Spreads the nodes out in space: links pull, everything else pushes apart. */
function layout(count: number, links: [number, number][]) {
  const random = seeded(5);
  const at = Array.from({ length: count }, () => [random() - 0.5, random() - 0.5, random() - 0.5]);
  for (let round = 0; round < 260; round++) {
    const heat = 0.09 * (1 - round / 260) + 0.004;
    const force = at.map((p) => p.map((v) => -v * 0.55));
    for (let i = 0; i < count; i++)
      for (let j = i + 1; j < count; j++) {
        const d = at[i].map((v, k) => v - at[j][k]);
        const push = 0.06 / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 0.002);
        d.forEach((v, k) => {
          force[i][k] += v * push;
          force[j][k] -= v * push;
        });
      }
    for (const [i, j] of links)
      at[i].forEach((v, k) => {
        const pull = (at[j][k] - v) * 1.5;
        force[i][k] += pull;
        force[j][k] -= pull;
      });
    at.forEach((p, i) => {
      const size = Math.hypot(...force[i]) || 1;
      const step = Math.min(heat, size * 0.1) / size;
      p.forEach((_, k) => (p[k] += force[i][k] * step));
    });
  }
  const middle = [0, 1, 2].map((k) => at.reduce((s, p) => s + p[k], 0) / (count || 1));
  const far = at.map((p) => Math.hypot(...p.map((v, k) => v - middle[k])) || 0.001);
  const reach = Math.max(0.001, ...far);
  // Pull in the outliers, so the graph fills its frame.
  return at.map((p, i) => p.map((v, k) => ((v - middle[k]) / far[i]) * (far[i] / reach) ** 0.65) as [number, number, number]);
}

const network =
  (nodes: NetworkNode[], pairs: [string, string][], signals: boolean): SceneSetup =>
  (canvas) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const index = new Map(nodes.map((n, i) => [n.id, i]));
    const links = pairs.flatMap(([a, b]) => {
      const i = index.get(a);
      const j = index.get(b);
      return i === undefined || j === undefined ? [] : [[i, j] as [number, number]];
    });
    const home = layout(nodes.length, links);
    const touches = nodes.map((_, i) => new Set(links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []))));
    const glow = nodes.map(() => 0);
    let focus = 0;

    return {
      draw(f) {
        begin2d(ctx, f);
        const { foreground, accent, background, muted } = f.colors;
        const unit = Math.min(f.width, f.height) * 0.42;
        const spots = home.map(([x, y, z], i) => {
          const bob = f.still ? 0 : Math.sin(f.time * 0.7 + i * 2.1) * 0.018;
          const p = rotate(x, y + bob, z, f.yaw, f.pitch);
          const near = 3.2 / (3.2 - p[2]);
          return { x: f.width / 2 + p[0] * unit * near, y: f.height / 2 - p[1] * unit * near, z: p[2], r: (3 + (nodes[i].size ?? 1) * 2.6) * near * Math.max(0.7, unit / 200) };
        });

        let picked = -1;
        if (f.pointer.inside)
          spots.forEach((s, i) => {
            if (Math.hypot(s.x - f.pointer.x, s.y - f.pointer.y) < s.r + 10 && (picked < 0 || s.z > spots[picked].z)) picked = i;
          });
        const ease = f.still ? 1 : 1 - Math.exp(-f.dt * 10);
        focus += ((picked >= 0 ? 1 : 0) - focus) * ease;
        glow.forEach((g, i) => (glow[i] += ((picked === i || (picked >= 0 && touches[picked].has(i)) ? 1 : 0) - g) * ease));
        const fog = (z: number) => 0.25 + ((z + 1) / 2) * 0.75;

        links.forEach(([a, b], n) => {
          const p = spots[a];
          const q = spots[b];
          const on = Math.min(glow[a], glow[b]) * (picked < 0 || a === picked || b === picked ? 1 : 0);
          const depth = fog((p.z + q.z) / 2);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = alpha(mix(foreground, accent, on), depth * (0.26 * (1 - focus * 0.7) + on * 0.7));
          ctx.lineWidth = 1 + on;
          ctx.stroke();
          if (!signals) return;
          const t = (f.time * 0.32 + n * 0.61) % 1.7;
          if (t > 1) return;
          const from = n % 2 ? q : p;
          const to = n % 2 ? p : q;
          const x = from.x + (to.x - from.x) * t;
          const y = from.y + (to.y - from.y) * t;
          const back = Math.max(0, t - 0.16);
          const line = ctx.createLinearGradient(x, y, from.x + (to.x - from.x) * back, from.y + (to.y - from.y) * back);
          const strong = depth * Math.sin(t * Math.PI) * (1 - focus * (1 - on) * 0.8);
          line.addColorStop(0, alpha(accent, strong));
          line.addColorStop(1, alpha(accent, 0));
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(from.x + (to.x - from.x) * back, from.y + (to.y - from.y) * back);
          ctx.strokeStyle = line;
          ctx.lineWidth = 2.5;
          ctx.lineCap = "round";
          ctx.stroke();
        });

        const order = spots.map((_, i) => i).sort((a, b) => spots[a].z - spots[b].z);
        for (const i of order) {
          const s = spots[i];
          const seen = fog(s.z) * (1 - focus * (1 - glow[i]) * 0.7);
          const big = (nodes[i].size ?? 1) > 1;
          const color = mix(big ? accent : mix(muted, foreground, 0.5), accent, glow[i]);
          // Solid first, so links stop at the edge of a faded node.
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r + 1.5, 0, Math.PI * 2);
          ctx.fillStyle = background.css;
          ctx.fill();
          const ball = ctx.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.1, s.x, s.y, s.r);
          ball.addColorStop(0, alpha(mix(color, { css: "", rgb: [1, 1, 1] }, 0.45), seen));
          ball.addColorStop(0.6, alpha(color, seen));
          ball.addColorStop(1, alpha(mix(color, { css: "", rgb: [0, 0, 0] }, 0.18), seen));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = ball;
          ctx.fill();
        }
        const taken: { left: number; top: number; right: number; bottom: number }[] = [];
        for (const i of order.reverse()) {
          const { label, size = 1 } = nodes[i];
          const s = spots[i];
          // Always name the big ones in front; name the rest when they light up.
          const show = Math.max(size > 1 ? Math.min(1, (s.z + 0.55) * 3) * (1 - focus) : 0, glow[i]);
          if (!label || show < 0.3) continue;
          const y = s.y - s.r - 6;
          const half = label.length * 3.6 + 10;
          if (taken.some((t) => s.x - half < t.right && s.x + half > t.left && y - 26 < t.bottom && y > t.top) && i !== picked) continue;
          taken.push(drawLabel(ctx, f, label, s.x, y, show));
        }
      },
    };
  };

export function NodeNetwork({ nodes, links, spin = 0.14, signals = true, label = "Network", className }: NodeNetworkProps) {
  // Keyed by content, so passing the same data again doesn't rebuild the graph.
  const data = JSON.stringify([nodes, links, signals]);
  const setup = React.useMemo(() => network(...(JSON.parse(data) as [NetworkNode[], [string, string][], boolean])), [data]);
  const name = (id: string) => nodes.find((n) => n.id === id)?.label;
  return (
    <Scene
      label={`${label}. Drag or use the arrow keys to turn it.`}
      setup={setup}
      drag
      spin={spin}
      pitch={0.25}
      className={cn("aspect-[4/3] w-full max-w-3xl", className)}
    >
      <ul className="sr-only">
        {links.map(([a, b]) => name(a) && name(b) && <li key={`${a}-${b}`}>{`${name(a)} connects to ${name(b)}`}</li>)}
      </ul>
    </Scene>
  );
}
