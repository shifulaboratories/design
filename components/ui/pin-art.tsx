"use client";
/**
 * PinArt: the desk toy with thousands of metal pins, standing up in the shape of your logo or a word. Press it and the pins keep the dent for a moment.
 *
 * Use when: a logo, a number or a short word should be something people can touch, in a hero or on an about page.
 *
 * Usage:
 * ```tsx
 * <PinArt label="Form 27" shapes={[{ text: "27" }, { path: "M12 2 22 20H2Z" }]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, createProgram, mix, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { isDark, view, type Vec3, type View } from "@/lib/solids";

/** A few characters, or a one-path SVG icon. `box` is the width of its viewBox, 24 unless you say. */
export type PinShape = { text: string } | { path: string; box?: number };

export type PinArtProps = {
  /** What the pins show, for screen readers. */
  label: string;
  /** One shape stays put. With several, the pins sink and rise into the next. */
  shapes: PinShape[];
  /** Seconds each shape stays up. */
  every?: number;
  className?: string;
};

const GAP = 0.105;
const RISE = 1.05;
/** The board runs past the frame by this much, so its edge never shows. */
const PAST = 1.5;

const vertex = `
layout(location = 0) in vec3 aAt; layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 iPlace; layout(location = 3) in float iUp;
uniform mat4 uView;
out vec3 vNormal, vAt; out float vUp, vDeep;
void main() {
  vec3 p = vec3(iPlace + aAt.xy, aAt.z + (aAt.z > -0.5 ? iUp : 0.0));
  vNormal = aNormal; vAt = p; vUp = iUp; vDeep = p.z - iUp;
  gl_Position = uView * vec4(p, 1.0);
}`;
const fragment = `
uniform vec3 uEye, uLow, uHigh, uAir; uniform float uDark, uRise;
in vec3 vNormal, vAt; in float vUp, vDeep; out vec4 color;
float studio(vec3 r) {
  float window = smoothstep(0.55, 0.25, abs(r.x + 0.4)) * smoothstep(0.4, 0.12, abs(r.y - 0.5));
  float strip = smoothstep(0.2, 0.04, abs(r.x - 0.68)) * smoothstep(-0.8, 0.1, r.y);
  return window * 1.25 + strip * 0.7 + smoothstep(-0.3, 1.0, r.y) * 0.4;
}
void main() {
  vec3 n = normalize(vNormal), look = normalize(uEye - vAt), r = reflect(-look, n);
  float high = clamp(vUp / uRise, 0.0, 1.0);
  vec3 base = pow(mix(uLow, uHigh, smoothstep(0.18, 0.7, high)), vec3(2.2));
  vec3 to = normalize(vec3(-0.5, 0.75, 0.8));
  float sun = max(dot(n, to), 0.0);
  // Shafts darken as they go down between their neighbours.
  float shade = smoothstep(-0.6, 0.02, vDeep) * mix(0.74, 1.0, smoothstep(0.0, 0.45, high));
  vec3 lit = base * (0.32 + sun * 0.62) + mix(vec3(0.5), base, 0.55) * studio(r) * 0.85;
  lit += pow(max(dot(n, normalize(look + to)), 0.0), 60.0) * 0.8;
  lit = mix(lit * 0.06, lit, shade);
  color = vec4(pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

/** One pin: a rounded head on a shaft, with its head at height 0. */
function pinMesh() {
  const around = 8, r = GAP * 0.44, points: number[] = [], faces: number[] = [];
  const rings: [z: number, radius: number, nz: number][] = [[0, 0.001, 1], [-0.12 * r, r * 0.55, 0.85], [-0.5 * r, r * 0.92, 0.42], [-r, r, 0], [-1.4, r, 0]];
  for (const [z, radius, nz] of rings)
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2, flat = Math.sqrt(1 - nz * nz);
      points.push(Math.cos(a) * radius, Math.sin(a) * radius, z, Math.cos(a) * flat, Math.sin(a) * flat, nz);
    }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < around; i++) {
      const a = k * around + i, b = k * around + ((i + 1) % around);
      faces.push(a, a + around, b, b, a + around, b + around);
    }
  return { points: new Float32Array(points), faces: new Uint16Array(faces) };
}

const build =
  (json: string, every: number): SceneSetup =>
  (canvas) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    const shapes = JSON.parse(json) as PinShape[];
    const mesh = pinMesh();
    let columns = 0, rows = 0, count = 0, shaped = "";
    let places = new Float32Array(0), up = new Float32Array(0), speed = new Float32Array(0), dent = new Float32Array(0);
    let reliefs: Float32Array[] = [];
    let camera: View | null = null;
    let last: Vec3 | null = null;

    const attribute = (slot: number, size: number, stride: number, offset: number, each: number) => {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(slot, each);
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW);
    attribute(0, 3, 24, 0, 0);
    attribute(1, 3, 24, 12, 0);
    const placeBuffer = gl.createBuffer(), upBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer);
    attribute(2, 2, 0, 0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, upBuffer);
    attribute(3, 1, 0, 0, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.faces, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);

    /** Draws a shape small, blurs it a little and reads how high each pin should stand. */
    const relief = (shape: PinShape, font: string) => {
      const k = 6, w = columns * k, h = Math.round(rows * k * 0.866);
      const paper = Object.assign(document.createElement("canvas"), { width: w, height: h });
      const ctx = paper.getContext("2d", { willReadFrequently: true })!;
      ctx.fillStyle = "#fff";
      if ("text" in shape) {
        ctx.font = `800 100px ${font}`;
        const m = ctx.measureText(shape.text), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        const size = Math.min((w * 0.88) / wide / PAST, (h * 0.66) / tall / PAST);
        ctx.setTransform(size, 0, 0, size, w / 2 - ((m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2) * size, h / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * size);
        ctx.fillText(shape.text, 0, 0);
      } else {
        const box = shape.box ?? 24, size = (Math.min(w, h) * 0.8) / PAST / box;
        ctx.setTransform(size, 0, 0, size, w / 2 - (box / 2) * size, h / 2 - (box / 2) * size);
        ctx.fill(new Path2D(shape.path), "evenodd");
      }
      const data = ctx.getImageData(0, 0, w, h).data;
      const ink = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] / 255);
      return Float32Array.from({ length: count }, (_, i) => {
        const x = (places[i * 2] / GAP + columns / 2) * k, y = h / 2 - (places[i * 2 + 1] / GAP) * k;
        let near = 0, wide = 0;
        for (let a = 0; a < 8; a++) {
          const c = Math.cos((a * Math.PI) / 4), s = Math.sin((a * Math.PI) / 4);
          near += ink(x + c * 3, y + s * 3);
          wide += ink(x + c * 13, y + s * 13);
        }
        // Full in the middle of a stroke, rounded off towards its edge.
        return (near / 8) * (0.66 + (wide / 8) * 0.34) * RISE;
      });
    };
    const layOut = (f: SceneFrame) => {
      const wide = f.width / f.height;
      rows = Math.round(clamp(f.height / 9, 42, 52) * PAST);
      columns = Math.round(Math.min(rows * 0.866 * wide, 128));
      count = columns * rows;
      places = new Float32Array(count * 2);
      for (let r = 0, i = 0; r < rows; r++)
        for (let c = 0; c < columns; c++, i++) places.set([(c - (columns - 1) / 2 + (r % 2 ? 0.25 : -0.25)) * GAP, (r - (rows - 1) / 2) * GAP * 0.866], i * 2);
      up = new Float32Array(count);
      speed = new Float32Array(count);
      dent = new Float32Array(count);
      reliefs = shapes.map((s) => relief(s, f.font));
      gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, places, gl.STATIC_DRAW);
    };

    return {
      draw(f) {
        const key = [Math.round(f.width / 24), Math.round(f.height / 24), f.font, document.fonts?.status].join();
        if (key !== shaped) {
          const first = !shaped;
          shaped = key;
          layOut(f);
          if (!first || f.still) up.set(reliefs[0]);
        }
        const wide = (columns * GAP) / 2 / PAST, tall = (rows * GAP * 0.866) / 2 / PAST;
        const look = f.still ? 0 : f.pointer.over;
        const target: Vec3 = [0, 0, 0.2];
        camera = view(f, {
          target,
          fit: [[-wide, 0, 0], [wide, 0, 0], [0, -tall, 0], [0, tall, 0]],
          lens: 30,
          yaw: -0.19 - (f.pointer.x / f.width - 0.5) * 0.2 * look,
          pitch: 0.22 + (f.pointer.y / f.height - 0.5) * 0.24 * look,
        });

        // Where the finger is on the board.
        const { from, along } = camera.ray(f.pointer.x, f.pointer.y);
        const t = (0.35 - from[2]) / along[2];
        const hand: Vec3 = [from[0] + along[0] * t, from[1] + along[1] * t, 0];
        const was = last ?? hand;
        last = hand;

        if (f.still) up.set(reliefs[0]);
        else {
          const turn = f.time / Math.max(1.5, every), now = Math.floor(turn) % shapes.length;
          const next = reliefs[now], since = (turn % 1) * Math.max(1.5, every);
          const dt = f.dt, pressed = look > 0.05;
          for (let i = 0; i < count; i++) {
            const x = places[i * 2], y = places[i * 2 + 1];
            // The new shape spreads out from the middle in a ring.
            const wait = Math.hypot(x, y) * 0.2;
            const settled = clamp((since - wait) / 0.25);
            const goal = shapes.length > 1 || f.time < 2 ? next[i] * settled : next[i];
            if (pressed) {
              // Distance to the stroke since the last frame, so a fast swipe leaves no gaps.
              const sx = hand[0] - was[0], sy = hand[1] - was[1], long = sx * sx + sy * sy;
              const s = long ? clamp(((x - was[0]) * sx + (y - was[1]) * sy) / long) : 0;
              const far = Math.hypot(x - was[0] - sx * s, y - was[1] - sy * s);
              if (far < 0.62) dent[i] = Math.max(dent[i], Math.sqrt(1 - (far / 0.62) ** 2) * look);
            }
            dent[i] *= Math.exp(-dt * 0.75);
            // Fingers push flat pins out from behind and raised ones back in.
            const want = goal + (goal > RISE * 0.4 ? -goal * 0.92 : RISE * 0.62) * dent[i];
            speed[i] += ((want - up[i]) * 260 - speed[i] * 21) * dt;
            up[i] += speed[i] * dt;
          }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, upBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, up, gl.DYNAMIC_DRAW);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(gl.getUniformLocation(p.program, "uView"), false, camera.matrix);
        const { background, foreground, accent } = f.colors, dark = isDark(f);
        set("uEye", camera.eye);
        set("uLow", mix(background, foreground, dark ? 0.42 : 0.16).rgb);
        set("uHigh", accent.rgb);
        set("uRise", RISE);
        gl.drawElementsInstanced(gl.TRIANGLES, mesh.faces.length, gl.UNSIGNED_SHORT, 0, count);
      },
      dispose: p.dispose,
    };
  };

export function PinArt({ label, shapes, every = 5, className }: PinArtProps) {
  // Keyed by content, so passing the same shapes again doesn't restart it.
  const json = JSON.stringify(shapes);
  const setup = React.useMemo(() => build(json, every), [json, every]);
  return (
    <div
      className={cn(
        "@container relative w-full rounded-ui border border-border bg-[color-mix(in_oklab,var(--foreground)_84%,black)] p-2 shadow-ui",
        className,
      )}
    >
      <div role="img" aria-label={label} className="absolute inset-0" />
      <Scene setup={setup} maxDpr={1.75} className="aspect-[4/3] w-full rounded-[calc(var(--radius)*0.7)] bg-[color-mix(in_oklab,var(--foreground)_60%,black)] @xl:aspect-[16/9]" />
    </div>
  );
}
