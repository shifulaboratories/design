"use client";
/**
 * HexMap: a world of small tiles where cities stand up as columns and every new event sends a ripple across the land.
 *
 * Use when: showing where things are happening right now, like orders, visits, sign-ups or incidents.
 *
 * Usage:
 * ```tsx
 * // Put each new event at the front of `events`; it lands on the map once.
 * <HexMap
 *   title="Orders right now"
 *   places={[
 *     { name: "Lagos", lat: 6.5, lng: 3.4, value: 420 },
 *     { name: "Tokyo", lat: 35.7, lng: 139.7, value: 910 },
 *   ]}
 *   events={[{ id: 1, place: "Lagos", text: "Two chairs, $240" }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { createLand } from "@/lib/land";
import { Scene, createProgram, mix, type SceneSetup } from "@/lib/scene";
import { isDark, view, type Vec3 } from "@/lib/solids";

export type HexPlace = { name: string; /** Degrees north. */ lat: number; /** Degrees east. */ lng: number; /** Sets the column's height. */ value: number };
export type HexEvent = { /** Tells events apart, so each lands once. */ id: string | number; /** Name of the place. */ place: string; /** Shown under the title. */ text?: string };

export type HexMapProps = {
  title: string;
  places: HexPlace[];
  /** What just happened, newest first. */
  events?: HexEvent[];
  prefix?: string;
  suffix?: string;
  /** Places whose name is always shown, biggest first. */
  labels?: number;
  className?: string;
};

const STEP = 0.1;
const WIDE = 10;
const TALLEST = 1.35;
const WAVES = 8;

/** Where a point on earth sits on the flat map. Slightly rounded, so the far north isn't stretched. */
const squeeze = (lat: number) => lerp(1, Math.cos((lat * Math.PI) / 180), 0.42);
const flatten = (lat: number, lng: number): [number, number] => [(lng / 360) * WIDE * squeeze(lat), ((14 - lat) / 360) * WIDE * 1.16];

/** The middle of every tile that is on land. */
function landTiles() {
  const land = createLand();
  const tiles: [number, number][] = [];
  const row = STEP * 0.866;
  for (let j = -28; j <= 28; j++)
    for (let i = -52; i <= 52; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * STEP, z = j * row;
      const lat = 14 - (z / 1.16 / WIDE) * 360;
      const lng = ((x / WIDE) * 360) / squeeze(lat);
      if (lat > 78 || lat < -56 || Math.abs(lng) > 180) continue;
      // Scattered Pacific islands would push the whole map to one side.
      if (lng < -100 && lat < 15) continue;
      if (land(lat, lng)) tiles.push([x, z]);
    }
  return tiles;
}

const vertex = `
layout(location = 0) in vec3 aAt; layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 iTile;
uniform mat4 uView; uniform vec4 uWave[${WAVES}]; uniform float uBeam;
out vec3 vNormal; out float vUp, vHeat, vLight, vEdge;
void main() {
  vec2 middle = iTile.xy;
  float lift = 0.0; vLight = 0.0;
  if (uBeam < 0.5) for (int i = 0; i < ${WAVES}; i++) {
    float age = uWave[i].z, d = distance(middle, uWave[i].xy);
    float ring = exp(-pow((d - age * 1.5) * 7.0, 2.0)) * exp(-age * 1.5) * uWave[i].w;
    lift += ring * 0.26; vLight += ring;
  }
  float tall = uBeam > 0.5 ? iTile.z : 0.05 + iTile.z + lift;
  float wide = uBeam > 0.5 ? 0.022 : ${(STEP * 0.5).toFixed(3)};
  vec3 at = vec3(middle.x + aAt.x * wide, aAt.y * tall, middle.y + aAt.z * wide);
  vNormal = aNormal; vUp = aAt.y; vHeat = iTile.w; vEdge = length(aAt.xz);
  gl_Position = uView * vec4(at, 1.0);
}`;

const fragment = `
uniform vec3 uLand, uAccent, uHot; uniform float uBeam, uDark;
in vec3 vNormal; in float vUp, vHeat, vLight, vEdge; out vec4 color;
void main() {
  if (uBeam > 0.5) { float a = vHeat * (1.0 - vUp) * 0.9; color = vec4(mix(uAccent, uHot, 0.35) * a, a); return; }
  float sun = dot(vNormal, normalize(vec3(-0.4, 0.9, 0.5)));
  vec3 base = mix(uLand, uAccent, smoothstep(0.02, 0.5, vHeat));
  base = mix(base, uHot, smoothstep(0.55, 1.15, vHeat) * 0.4);
  base = mix(base, uAccent, clamp(vLight * 0.9, 0.0, 0.85));
  float lit = mix(0.62, 1.06, clamp(sun, 0.0, 1.0));
  // Sides fall into shade near the ground; a bright rim marks the top.
  if (vNormal.y < 0.5) lit *= mix(0.6, 1.0, vUp);
  else lit += smoothstep(0.78, 0.98, vEdge) * mix(0.16, 0.3, uDark);
  color = vec4(clamp(base * lit, 0.0, 1.0), 1.0);
}`;

/** A six-sided column, one wide and one tall, without its bottom. */
function hexColumn() {
  const out: number[] = [];
  const corner = (i: number) => {
    const a = ((i + 0.5) * Math.PI) / 3;
    return [Math.cos(a), Math.sin(a)];
  };
  const inner = 1.04; // Neighbours leave a hairline between them.
  for (let i = 0; i < 6; i++) {
    const [ax, az] = corner(i).map((v) => v * inner), [bx, bz] = corner(i + 1).map((v) => v * inner);
    out.push(0, 1, 0, 0, 1, 0, bx, 1, bz, 0, 1, 0, ax, 1, az, 0, 1, 0);
    const a = ((i + 1) * Math.PI) / 3, n = [Math.cos(a), 0, Math.sin(a)];
    for (const [x, y, z] of [[ax, 0, az], [ax, 1, az], [bx, 1, bz], [ax, 0, az], [bx, 1, bz], [bx, 0, bz]]) out.push(x, y, z, ...n);
  }
  return new Float32Array(out);
}

type Spot = HexPlace & { x: number; z: number; tile: number };

function createMap(onPick: (name: string | null) => void) {
  let places: HexPlace[] = [];
  let stale = true;
  let redraw = () => {};
  let queue: string[] = [];
  const known = new Set<string | number>();

  const setup: SceneSetup = (canvas, root, again) => {
    const made = createProgram(canvas, vertex, fragment);
    if (!made) return null;
    redraw = again;
    const { gl, program, set } = made;
    const tiles = landTiles();
    const mesh = hexColumn();
    const shape = gl.createVertexArray();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const uView = gl.getUniformLocation(program, "uView"), uWave = gl.getUniformLocation(program, "uWave");

    const now = new Float32Array(tiles.length);
    const goal = new Float32Array(tiles.length);
    const data = new Float32Array(tiles.length * 4);
    const waves = Array.from({ length: WAVES }, () => ({ x: 0, z: 0, age: 99, power: 0 }));
    let spots: Spot[] = [];
    let next = 0;
    let wait = 0.4;
    let picked: string | null = null;
    let keyed = -1;

    const settle = () => {
      stale = false;
      const max = Math.max(...places.map((p) => p.value), 1e-9);
      goal.fill(0);
      spots = places.map((p) => {
        const [x, z] = flatten(p.lat, p.lng);
        let tile = 0, best = Infinity;
        tiles.forEach(([tx, tz], i) => {
          const d = Math.hypot(tx - x, tz - z);
          if (d < best) [best, tile] = [d, i];
        });
        const [cx, cz] = tiles[tile];
        const share = Math.max(0, p.value) / max;
        // A city is one tall column with lower ones crowding round it.
        tiles.forEach(([tx, tz], i) => {
          const d = Math.hypot(tx - cx, tz - cz) / STEP;
          if (d > 3.6) return;
          const uneven = 0.75 + (((i * 7919) % 13) / 13) * 0.5;
          goal[i] = Math.max(goal[i], share * (d < 0.5 ? 1 : Math.exp(-d * 0.95) * uneven));
        });
        return { ...p, x: cx, z: cz, tile };
      });
    };

    return {
      draw(f) {
        if (stale) settle();
        const dark = isDark(f);
        wait -= f.dt;
        if (f.still) queue = [];
        if (queue.length && wait <= 0) {
          const spot = spots.find((s) => s.name === queue[0]);
          queue.shift();
          wait = 0.28;
          if (spot) {
            waves[next] = { x: spot.x, z: spot.z, age: 0, power: 1 };
            next = (next + 1) % WAVES;
          }
        }
        for (const w of waves) w.age += f.dt;

        const yaw = Math.sin(f.yaw) * 0.6;
        const pitch = clamp(f.pitch, 0.35, 1.35);
        const fit: Vec3[] = [[-3.75, 0, -1.7], [3.95, 0, -1.7], [-3.1, 0, 0], [4.75, 0, 1.5], [-1.9, 0, 2.05], [4.3, 0, 1.6], [0.2, 1, -1.6]];
        const camera = view(f, { target: [0.4, 0.15, 0.1], fit, lens: 24, yaw, pitch });

        for (let i = 0; i < tiles.length; i++) {
          now[i] = f.still ? goal[i] : damp(now[i], goal[i], 3.2, f.dt);
          data.set([tiles[i][0], tiles[i][1], now[i] * TALLEST, now[i]], i * 4);
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.uniformMatrix4fv(uView, false, camera.matrix);
        gl.uniform4fv(uWave, waves.flatMap((w) => [w.x, w.z, w.age, w.power]));
        const { accent, background, foreground } = f.colors;
        set("uLand", mix(background, foreground, dark ? 0.2 : 0.17).rgb);
        set("uAccent", accent.rgb);
        set("uHot", dark ? foreground.rgb : mix(accent, foreground, 0.5).rgb);
        set("uDark", dark ? 1 : 0);
        set("uBeam", 0);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 6, tiles.length);

        // A shaft of light where each event lands.
        const beams = waves.filter((w) => w.age < 0.9);
        if (beams.length) {
          gl.enable(gl.BLEND);
          gl.depthMask(false);
          set("uBeam", 1);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(beams.flatMap((w) => [w.x, w.z, 2.6, (1 - w.age / 0.9) ** 1.5])), gl.DYNAMIC_DRAW);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 6, beams.length);
          gl.depthMask(true);
        }

        // Names stand on their columns. The pointer or the arrow keys pick one.
        const tops = spots.map((s) => camera.project([s.x, 0.05 + now[s.tile] * TALLEST, s.z]));
        if (f.pointer.inside) keyed = -1;
        let hit = keyed;
        if (f.pointer.inside) {
          let best = 34;
          tops.forEach(([x, y], i) => {
            const base = camera.project([spots[i].x, 0, spots[i].z])[1];
            const d = Math.hypot(x - f.pointer.x, f.pointer.y < y ? y - f.pointer.y : f.pointer.y > base ? f.pointer.y - base : 0);
            if (d < best) [best, hit] = [d, i];
          });
        }
        const name = hit >= 0 ? (spots[hit]?.name ?? null) : null;
        if (name !== picked) {
          picked = name;
          onPick(name);
        }
        const used: [number, number, number, number][] = [];
        const names = [...root.querySelectorAll<HTMLElement>("[data-place]")];
        names.sort((a, b) => Number(b.dataset.place === picked) - Number(a.dataset.place === picked));
        for (const el of names) {
          const i = spots.findIndex((s) => s.name === el.dataset.place);
          if (i < 0) continue;
          const w = el.offsetWidth, h = el.offsetHeight;
          const x = clamp(tops[i][0] - w / 2, 2, Math.max(2, f.width - w - 2)), y = Math.max(2, tops[i][1] - h - 7);
          const clash = used.some(([a, b, c, d]) => x < c + 3 && x + w > a - 3 && y < d + 2 && y + h > b - 2);
          el.style.visibility = clash ? "hidden" : "visible";
          if (!clash) used.push([x, y, x + w, y + h]);
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        }
      },
      key(key) {
        const by = { ArrowDown: 1, ArrowUp: -1 }[key];
        if (key === "Escape") keyed = -1;
        else if (by && spots.length) keyed = keyed < 0 ? (by > 0 ? 0 : spots.length - 1) : (keyed + by + spots.length) % spots.length;
        else return false;
        return true;
      },
      dispose: made.dispose,
    };
  };

  return {
    setup,
    set(list: HexPlace[]) {
      places = list;
      stale = true;
      redraw();
    },
    land(events: HexEvent[]) {
      for (const e of [...events].reverse()) {
        if (known.has(e.id)) continue;
        known.add(e.id);
        queue.push(e.place);
      }
      queue = queue.slice(-WAVES);
    },
  };
}

export function HexMap({ title, places, events = [], prefix = "", suffix = "", labels = 6, className }: HexMapProps) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [map] = React.useState(() => createMap(setPicked));
  const sorted = React.useMemo(() => [...places].sort((a, b) => b.value - a.value), [places]);
  React.useEffect(() => map.set(sorted), [map, sorted]);
  React.useEffect(() => map.land(events), [map, events]);
  const total = places.reduce((sum, p) => sum + p.value, 0);
  const write = (n: number) => `${prefix}${Math.round(n).toLocaleString("en-US")}${suffix}`;
  const latest = events[0];

  return (
    <figure className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <figcaption className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <span>
          <span className="block text-sm font-medium text-muted">{title}</span>
          <span className="display block text-4xl leading-tight tabular-nums @lg:text-5xl">{write(total)}</span>
        </span>
        {latest && (
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent" />
            <span className="truncate">
              <span className="font-medium">{latest.place}</span>
              {latest.text && <span className="text-muted">{` ${latest.text}`}</span>}
            </span>
          </span>
        )}
      </figcaption>
      <Scene
        label={`${title}, on a world map. Drag to turn. Use the up and down arrow keys to read each place.`}
        setup={map.setup}
        drag
        yaw={0.16}
        pitch={0.78}
        maxPitch={1.35}
        className="mt-2 aspect-[16/11] w-full @lg:aspect-[2/1]"
      >
        <div aria-hidden className="pointer-events-none">
          {sorted.map((p, i) =>
            i < labels || p.name === picked ? (
              <span
                key={p.name}
                data-place={p.name}
                className={cn(
                  "invisible absolute top-0 left-0 rounded-[calc(var(--radius)*0.4)] border px-1.5 py-0.5 text-xs whitespace-nowrap tabular-nums",
                  p.name === picked ? "z-10 border-foreground bg-foreground text-background" : "border-border bg-surface text-foreground",
                )}
              >
                {p.name} <span className="font-semibold">{write(p.value)}</span>
              </span>
            ) : null,
          )}
        </div>
      </Scene>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.name}>
                <th scope="row">{p.name}</th>
                <td>{write(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
