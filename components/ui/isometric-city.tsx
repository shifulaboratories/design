"use client";
/**
 * IsometricCity: a small city where each building is one record, and its height is the number. Hover or use the arrow keys to read them.
 *
 * Use when: a dashboard or report wants to compare 9 to 49 values in a way people will remember.
 *
 * Usage:
 * ```tsx
 * <IsometricCity data={[{ label: "Austin", value: 420 }, { label: "Denver", value: 310 }]} unit="orders" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, begin2d, drawLabel, mix, rotate, seeded, type SceneFrame, type SceneSetup } from "@/lib/scene";

export type CityBlock = { label: string; value: number };

export type IsometricCityProps = {
  /** One building per item, laid out in rows. */
  data: CityBlock[];
  /** Buildings per row. Picks a square by default. */
  columns?: number;
  /** Put before the number, like "$". */
  prefix?: string;
  /** Put after the number, like "orders". */
  unit?: string;
  /** Title of the data, for screen readers. */
  label?: string;
  className?: string;
};

type Point = [number, number];

const inside = ([x, y]: Point, shape: Point[]) => {
  let hit = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [xi, yi] = shape[i];
    const [xj, yj] = shape[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

const read = (b: CityBlock, prefix: string, unit: string) => `${b.label}: ${prefix}${b.value.toLocaleString("en-US")}${unit && ` ${unit}`}`;

const city =
  (data: CityBlock[], columns: number, prefix: string, unit: string, announce: (text: string) => void): SceneSetup =>
  (canvas) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const rows = Math.ceil(data.length / columns);
    const span = Math.max(columns, rows);
    const top = Math.max(1, ...data.map((d) => d.value));
    const random = seeded(11);
    const blocks = data.map((d, i) => ({
      ...d,
      i,
      x: (i % columns) - (columns - 1) / 2,
      z: Math.floor(i / columns) - (rows - 1) / 2,
      tall: 0.12 + (Math.max(0, d.value) / top) * span * 0.62,
      half: 0.33 + random() * 0.05,
      lift: 0,
      lit: Array.from({ length: 96 }, () => random() < 0.42),
    }));
    let picked = -1;
    let age = 0;
    let lastPointer = "";

    const draw = (f: SceneFrame) => {
      begin2d(ctx, f);
      const { background, surface, foreground, accent, border } = f.colors;
      const dark = foreground.rgb[0] + foreground.rgb[1] > background.rgb[0] + background.rgb[1];
      age += f.dt;
      const scale = Math.min(f.width / (span * 1.62), f.height / (span * 1.42));
      const cx = f.width / 2;
      const pitch = Math.max(0.2, f.pitch);
      const cy = f.height * (0.5 + 0.14 * Math.cos(pitch));
      const to = (x: number, y: number, z: number): Point => {
        const p = rotate(x, y, z, f.yaw, pitch);
        return [cx + p[0] * scale, cy - p[1] * scale];
      };
      const fill = (shape: Point[], style: string) => {
        ctx.beginPath();
        shape.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = style;
        ctx.fill();
      };

      // The ground, with streets between the blocks.
      const w = columns / 2 + 0.15;
      const d = rows / 2 + 0.15;
      fill([to(-w, 0, -d), to(w, 0, -d), to(w, 0, d), to(-w, 0, d)], mix(background, surface, 0.5).css);
      ctx.strokeStyle = border.css;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      for (let i = 1; i < columns; i++) {
        ctx.moveTo(...to(i - columns / 2, 0, -d));
        ctx.lineTo(...to(i - columns / 2, 0, d));
      }
      for (let i = 1; i < rows; i++) {
        ctx.moveTo(...to(-w, 0, i - rows / 2));
        ctx.lineTo(...to(w, 0, i - rows / 2));
      }
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      const faces = blocks.map((b) => {
        const wait = (b.i % columns) * 0.05 + Math.floor(b.i / columns) * 0.07;
        const t = f.still ? 1 : Math.max(0, Math.min(1, (age - wait) / 0.9));
        b.lift += ((picked === b.i ? 1 : 0) - b.lift) * (f.still ? 1 : 1 - Math.exp(-f.dt * 12));
        // Rises past its height, then settles.
        const grow = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
        const y = Math.max(0.02, b.tall * grow) + b.lift * 0.12;
        const h = b.half + b.lift * 0.04;
        const corners: Point[] = [[-h, -h], [h, -h], [h, h], [-h, h]];
        const roof = corners.map(([x, z]) => to(b.x + x, y, b.z + z));
        const sides = corners.flatMap(([x, z], k) => {
          const [x2, z2] = corners[(k + 1) % 4];
          // Which way this wall faces, turned with the view.
          const out = rotate((x + x2) / 2 / h, 0, (z + z2) / 2 / h, f.yaw, 0);
          if (out[2] <= 0.001) return [];
          return [{ k, light: 0.5 - out[0] * 0.5, shape: [to(b.x + x, 0, b.z + z), to(b.x + x2, 0, b.z + z2), roof[(k + 1) % 4], roof[k]] }];
        });
        return { b, y, corners, roof, sides, depth: rotate(b.x, 0, b.z, f.yaw, 0)[2] };
      });
      faces.sort((p, q) => p.depth - q.depth);

      // Read the pointer against this frame, front buildings first. Moving it takes over from the keyboard.
      const spot = f.pointer.inside ? `${Math.round(f.pointer.x)},${Math.round(f.pointer.y)}` : "";
      if (spot !== lastPointer) {
        const hit = spot ? faces.findLast((s) => [s.roof, ...s.sides.map((x) => x.shape)].some((shape) => inside([f.pointer.x, f.pointer.y], shape))) : undefined;
        picked = hit ? hit.b.i : -1;
        lastPointer = spot;
      }

      for (const { b, y, corners, roof, sides } of faces) {
        const rank = Math.max(0, b.value) / top;
        const tint = b.lift * 0.85 + (1 - b.lift) * rank ** 1.8 * 0.92;
        const paint = mix(mix(surface, foreground, dark ? 0.2 : 0.1), accent, tint);
        for (const { k, light, shape } of sides) {
          fill(shape, mix(paint, dark ? background : foreground, 0.05 + (1 - light) * 0.24).css);
          // Windows: two columns, one row per bit of height.
          const [x, z] = corners[k];
          const [x2, z2] = corners[(k + 1) % 4];
          const floors = Math.min(12, Math.floor(y / 0.24));
          ctx.beginPath();
          for (let n = 0; n < floors; n++)
            for (let c = 0; c < 3; c++) {
              if (!b.lit[(n * 3 + c + k * 24) % 96]) continue;
              const along = (t: number, up: number) => to(b.x + x + (x2 - x) * t, up, b.z + z + (z2 - z) * t);
              const l = 0.16 + c * 0.25;
              const base = ((n + 0.32) / floors) * y;
              const pane = [along(l, base), along(l + 0.16, base), along(l + 0.16, base + 0.1), along(l, base + 0.1)];
              pane.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
              ctx.closePath();
            }
          ctx.fillStyle = mix(paint, dark ? foreground : surface, dark ? 0.55 : 0.75).css;
          ctx.fill();
        }
        fill(roof, mix(paint, dark ? foreground : surface, dark ? 0.1 : 0.3).css);
        ctx.strokeStyle = mix(paint, dark ? foreground : surface, dark ? 0.25 : 0.6).css;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const chosen = faces.find((s) => s.b.i === picked);
      if (chosen) {
        const [x, y] = to(chosen.b.x, chosen.y, chosen.b.z);
        drawLabel(ctx, f, read(chosen.b, prefix, unit), x, y - 14);
      }
    };

    return {
      draw,
      key(key) {
        const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[key];
        if (key === "Escape" && picked >= 0) {
          picked = -1;
          return true;
        }
        if (!by) return false;
        const next = picked < 0 ? 0 : picked + by;
        if (next >= 0 && next < data.length) picked = next;
        announce(read(data[picked], prefix, unit));
        return true;
      },
    };
  };

export function IsometricCity({ data, columns, prefix = "", unit = "", label = "City chart", className }: IsometricCityProps) {
  const [said, setSaid] = React.useState("");
  const across = columns ?? Math.ceil(Math.sqrt(data.length));
  // Keyed by content, so passing the same data again doesn't rebuild the city.
  const json = JSON.stringify(data);
  const setup = React.useMemo(() => city(JSON.parse(json) as CityBlock[], across, prefix, unit, setSaid), [json, across, prefix, unit]);
  return (
    <Scene
      label={`${label}. Use the arrow keys to read each building.`}
      setup={setup}
      drag
      yaw={-Math.PI / 4}
      pitch={0.56}
      maxPitch={0.85}
      className={cn("aspect-[4/3] w-full max-w-3xl", className)}
    >
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((b) => (
            <tr key={b.label}>
              <th scope="row">{b.label}</th>
              <td>{`${prefix}${b.value.toLocaleString("en-US")}${unit && ` ${unit}`}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status" className="sr-only">{said}</p>
    </Scene>
  );
}
