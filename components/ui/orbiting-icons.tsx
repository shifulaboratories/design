"use client";
/**
 * OrbitingIcons: icons circling your logo on tilted rings, passing in front of it and behind it.
 *
 * Use when: showing the tools a product connects to, or the parts that revolve around one core.
 *
 * Usage:
 * ```tsx
 * <OrbitingIcons
 *   center={<Logo />}
 *   rings={[
 *     [{ label: "Email", icon: <Mail /> }, { label: "Calendar", icon: <Calendar /> }],
 *     [{ label: "Payments", icon: <CreditCard /> }, { label: "Files", icon: <Folder /> }],
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, rotate, type SceneSetup } from "@/lib/scene";

export type OrbitItem = { label: string; icon: React.ReactNode };

export type OrbitingIconsProps = {
  /** Your logo or mark, in the middle. */
  center: React.ReactNode;
  /** One list of icons per ring, from the inside out. Up to four rings. */
  rings: OrbitItem[][];
  /** How fast they travel, 1 is normal. */
  speed?: number;
  /** What the group is, for screen readers. */
  label?: string;
  className?: string;
};

/** How each ring leans: forwards and sideways, in radians. */
const leans = [[0.98, -0.3], [1.04, 0.24], [0.96, -0.14], [1.02, 0.36]];

/** Position of a point on a ring, in percent of the frame's width from its middle. z runs from -1 (back) to 1 (front). */
function place(ring: number, rings: number, angle: number, sway: number, pitch: number) {
  const radius = 19 + ((ring + 1) / rings) * 23;
  const [tip, roll] = leans[ring % leans.length];
  const x = Math.cos(angle);
  const z = Math.sin(angle);
  // A flat circle, leaned towards the viewer, then rolled.
  const [, y1, z1] = rotate(x, 0, z, 0, Math.PI / 2 - tip + pitch);
  const x1 = x * Math.cos(sway) + z1 * Math.sin(sway);
  const z2 = z1 * Math.cos(sway) - x * Math.sin(sway);
  const near = 3.4 / (3.4 - z2);
  return {
    x: (x1 * Math.cos(roll) - y1 * Math.sin(roll)) * radius * near,
    y: -(x1 * Math.sin(roll) + y1 * Math.cos(roll)) * radius * near,
    z: z2,
  };
}

const start = (ring: number, i: number, count: number) => (i / count) * Math.PI * 2 + ring * 2.25;

function itemStyle(ring: number, rings: number, angle: number, sway: number, pitch: number) {
  const { x, y, z } = place(ring, rings, angle, sway, pitch);
  const near = (z + 1) / 2;
  return {
    transform: `translate(-50%, -50%) translate(${x.toFixed(2)}cqw, ${y.toFixed(2)}cqw) scale(${(0.66 + near * 0.42).toFixed(3)})`,
    // The logo sits at 50: icons on the far side go behind it.
    zIndex: String(Math.round(near * 100)),
    opacity: (0.45 + near * 0.55).toFixed(2),
  };
}

/** One half of a ring as an SVG path, in the frame's percent units. */
function halfRing(ring: number, rings: number, front: boolean, sway: number, pitch: number) {
  let d = "";
  let pen = false;
  for (let i = 0; i <= 96; i++) {
    const p = place(ring, rings, (i / 96) * Math.PI * 2, sway, pitch);
    const mine = p.z >= 0 === front;
    // One point past the end, so the halves meet.
    if (mine || pen) d += `${pen ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    pen = mine;
  }
  return d;
}

const orbit =
  (counts: number[], speed: number): SceneSetup =>
  (_, root) => {
    const icons = [...root.querySelectorAll<HTMLElement>("[data-orbit]")];
    const halves = [...root.querySelectorAll<SVGPathElement>("[data-half]")];
    let pace = 1;
    let angle = 0;
    return {
      draw(f) {
        // Slow right down under the cursor, so an icon can be read.
        pace += ((f.pointer.inside ? 0.12 : 1) - pace) * (1 - Math.exp(-f.dt * 4));
        angle += f.dt * 0.26 * speed * pace;
        const sway = (f.pointer.x / f.width - 0.5) * 0.35 * f.pointer.over;
        const pitch = f.pitch + (f.pointer.y / f.height - 0.5) * 0.2 * f.pointer.over;
        for (const el of icons) {
          const [ring, i] = el.dataset.orbit!.split("-").map(Number);
          const way = ring % 2 ? -1 : 1;
          Object.assign(el.style, itemStyle(ring, counts.length, start(ring, i, counts[ring]) + (angle * way) / (1 + ring * 0.35) - f.yaw, sway, pitch));
        }
        for (const path of halves) path.setAttribute("d", halfRing(Number(path.dataset.ring), counts.length, path.dataset.half === "front", sway, pitch));
      },
    };
  };

export function OrbitingIcons({ center, rings, speed = 1, label = "Connected tools", className }: OrbitingIconsProps) {
  const counts = rings.map((r) => r.length).join();
  const setup = React.useMemo(() => orbit(counts.split(",").map(Number), speed), [counts, speed]);
  const lines = (half: "front" | "back") => (
    <svg aria-hidden viewBox="-50 -50 100 100" className={cn("pointer-events-none absolute inset-x-0 top-1/2 aspect-square w-full -translate-y-1/2 text-foreground", half === "front" ? "z-[51]" : "z-0")}>
      {rings.map((_, r) => (
        <path
          key={r}
          data-half={half}
          data-ring={r}
          d={halfRing(r, rings.length, half === "front", 0, 0)}
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          opacity={half === "front" ? 0.3 : 0.13}
        />
      ))}
    </svg>
  );
  return (
    <Scene label={label} setup={setup} drag maxPitch={0.18} className={cn("@container aspect-[5/4] w-full max-w-xl", className)}>
      {lines("back")}
      <div className="absolute top-1/2 left-1/2 z-50 grid size-[20cqw] -translate-1/2 place-items-center rounded-full border border-border bg-surface shadow-ui">
        <div aria-hidden className="absolute -inset-[8cqw] -z-10 rounded-full bg-[radial-gradient(closest-side,var(--accent),transparent)] opacity-20" />
        {center}
      </div>
      {lines("front")}
      <ul>
        {rings.flatMap((items, r) =>
          items.map((item, i) => (
            <li
              key={`${r}-${item.label}`}
              data-orbit={`${r}-${i}`}
              title={item.label}
              style={itemStyle(r, rings.length, start(r, i, items.length), 0, 0) as unknown as React.CSSProperties}
              className="absolute top-1/2 left-1/2 grid size-[max(2.5rem,10cqw)] place-items-center rounded-control border border-border bg-surface text-foreground shadow-ui will-change-transform [&_svg]:size-[42%]"
            >
              <span aria-hidden className="contents">{item.icon}</span>
              <span className="sr-only">{item.label}</span>
            </li>
          )),
        )}
      </ul>
    </Scene>
  );
}
