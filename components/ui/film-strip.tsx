"use client";
/**
 * FilmStrip: pictures as frames on a reel of film that curls through the page. Drag it along and it bends with the pull.
 *
 * Use when: a film, photo or event page wants its pictures shown in order as one physical object.
 *
 * Usage:
 * ```tsx
 * <FilmStrip
 *   label="Stills"
 *   frames={[
 *     { src: "/stills/01.jpg", alt: "The opening shot of the desert" },
 *     { src: "/stills/02.jpg", alt: "Moonrise over the sea" },
 *   ]}
 *   edgeText="STUDIO 400"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, createProgram, type SceneSetup } from "@/lib/scene";
import { drawCover, loadLayers } from "@/lib/textures";

export type FilmStripProps = {
  /** Name of the strip for screen readers. */
  label: string;
  /** The pictures, in order. They repeat along the reel. */
  frames: { src: string; alt: string }[];
  /** How tightly the strip curls, 0 (flat) to 1. */
  curl?: number;
  /** Idle speed, in frames per second. Below 0 runs the other way. */
  speed?: number;
  /** Small print along the edge of the film, next to the frame numbers. */
  edgeText?: string;
  className?: string;
};

/** One frame of film in texture pixels: 3:2 picture, with a band of sprocket holes above and below. */
const FRAME = { width: 640, height: 560, pictureWidth: 612, pictureHeight: 408 };
const POINTS = 400;

const vertex = `
layout(location = 0) in vec4 spine; layout(location = 1) in vec3 across; layout(location = 2) in vec3 facing;
uniform vec2 uView; uniform float uUnit, uTall;
out float vAlong, vAcross, vDeep; out vec3 vNormal;
void main() {
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  vec3 p = spine.xyz + across * side * uTall * 0.5;
  vAlong = spine.w; vAcross = 0.5 - side * 0.5; vDeep = p.z;
  float near = 6.0 / (6.0 - min(p.z, 4.0));
  gl_Position = vec4(p.xy * near * uUnit * 2.0 / uView, clamp(-p.z * 0.05, -0.99, 0.99), 1.0);
  vNormal = facing;
}`;

const fragment = `
precision highp sampler2DArray;
uniform sampler2DArray uFrames; uniform float uCount, uOffset; uniform vec3 uFog;
in float vAlong, vAcross, vDeep; in vec3 vNormal; out vec4 color;
void main() {
  float at = vAlong + uOffset, i = floor(at);
  vec2 uv = vec2(at - i, vAcross);
  // Steady steps across the seam between frames, so no line shows there.
  vec4 film = textureGrad(uFrames, vec3(uv, mod(i, uCount)), dFdx(vec2(vAlong, vAcross)), dFdy(vec2(vAlong, vAcross)));
  // Which side is towards us, allowing for perspective.
  bool front = gl_FrontFacing;
  vec3 n = normalize(front ? vNormal : -vNormal);
  vec3 light = normalize(vec3(-0.4, 0.55, 0.8));
  vec3 c = film.rgb / max(film.a, 0.001);
  // From behind you see the dull side of the film.
  if (!front) c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.45) * 0.55;
  c *= 0.62 + 0.55 * max(dot(n, light), 0.0);
  c += pow(max(dot(reflect(-light, n), vec3(0.0, 0.0, 1.0)), 0.0), 22.0) * 0.28;
  c = mix(c, uFog, smoothstep(0.2, -3.4, vDeep) * 0.55);
  float a = smoothstep(0.35, 0.65, film.a);
  if (a < 0.02) discard;
  color = vec4(clamp(c, 0.0, 1.0) * a, a);
}`;

function paintFrame(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null, index: number, count: number, edgeText: string) {
  const { width: w, height: h, pictureWidth: pw, pictureHeight: ph } = FRAME;
  const top = (h - ph) / 2;
  // Warm brown film with a paler cut edge, so it shows on dark pages too.
  ctx.fillStyle = "rgb(150 118 98)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgb(48 34 28)";
  ctx.fillRect(0, 3, w, h - 6);
  if (image) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect((w - pw) / 2, top, pw, ph, 10);
    ctx.clip();
    drawCover(ctx, image, (w - pw) / 2, top, pw, ph);
    ctx.restore();
  }
  ctx.fillStyle = "rgb(255 176 74)";
  ctx.font = "600 17px ui-monospace, monospace";
  ctx.textBaseline = "middle";
  ctx.fillText(`${index + 1}`, 26, 13);
  ctx.fillText(`▸ ${index + 1}A`, w / 2 + 20, 13);
  if (edgeText && index % 2 === 0) ctx.fillText(edgeText, 26, h - 12);
  ctx.globalCompositeOperation = "destination-out";
  const holes = 8;
  for (let i = 0; i < holes; i++)
    for (const y of [28, h - 28 - 34]) {
      ctx.beginPath();
      ctx.roundRect(((i + 0.5) / holes) * w - 13, y, 26, 34, 7);
      ctx.fill();
    }
  ctx.globalCompositeOperation = "source-over";
}

const run =
  (sources: string[], curl: number, speed: number, edgeText: string): SceneSetup =>
  (canvas, root, redraw) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    const tall = 1.7;
    const long = (tall * FRAME.width) / FRAME.height;
    const spine = new Float32Array(POINTS * 2 * 4);
    const across = new Float32Array(POINTS * 2 * 3);
    const facing = new Float32Array(POINTS * 2 * 3);
    const strips = [spine, across, facing];
    const buffers = strips.map((data, slot) => {
      const made = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, made);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, slot ? 3 : 4, gl.FLOAT, false, 0, 0);
      return made;
    });
    // The strip runs left to right with its bottom edge first, which is clockwise.
    gl.frontFace(gl.CW);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let ready = false;
    let offset = 0;
    let velocity = speed;
    let strain = 0;
    loadLayers(gl, sources, { width: FRAME.width, height: FRAME.height, paint: (ctx, image, i) => paintFrame(ctx, image, i, sources.length, edgeText) }, () => {
      ready = true;
      root.dataset.painted = "";
      redraw();
    });

    let drag: { id: number; x: number; at: number } | null = null;
    const events = new AbortController();
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => root.addEventListener(type, fn, { signal: events.signal });
    /** Frames per pixel dragged. */
    const scale = () => 1 / (long * Math.min(root.clientHeight * 0.3, root.clientWidth * 0.3));
    on("pointerdown", (e) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest("button, a"))) return;
      drag = { id: e.pointerId, x: e.clientX, at: e.timeStamp };
      velocity = 0;
      root.setPointerCapture(e.pointerId);
    });
    on("pointermove", (e) => {
      if (drag?.id !== e.pointerId) return;
      const by = -(e.clientX - drag.x) * scale();
      const dt = Math.max((e.timeStamp - drag.at) / 1000, 1 / 240);
      offset += by;
      velocity += (clamp(by / dt, -14, 14) - velocity) * 0.4;
      drag = { id: e.pointerId, x: e.clientX, at: e.timeStamp };
      redraw();
    });
    const release = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      if (e.timeStamp - drag.at > 80) velocity = 0;
      drag = null;
    };
    on("pointerup", release);
    on("pointercancel", release);
    let nudge = 0;

    /** Lays the strip along its path: a long S that swings out of the page and curls over in the middle. */
    const shape = (time: number, half: number) => {
      const c = curl * (1 + strain * 0.35);
      let x = 0, y = 0, z = 0;
      const total = half * 2;
      const ds = total / (POINTS - 1);
      const at: number[][] = [];
      for (let i = 0; i < POINTS; i++) {
        const s = i * ds - half;
        const u = s / long;
        // Heading turns one way, then back, so the strip swings towards you and away.
        const heading = c * (1.75 * Math.sin(u * 0.95 + 0.35 + time * 0.12) + 0.3 * Math.sin(u * 2.1 - time * 0.2)) + strain * 0.3 * Math.sin(u * 1.3);
        const climb = c * (0.26 * Math.sin(u * 0.62 - 0.5 + time * 0.1) + 0.12);
        const roll = c * (0.42 * Math.sin(u * 0.8 + 1.1 - time * 0.13) - 0.12);
        const cy = Math.cos(climb);
        const dx = Math.cos(heading) * cy, dy = Math.sin(climb), dz = -Math.sin(heading) * cy;
        at.push([x, y, z, dx, dy, dz, roll, u]);
        x += dx * ds;
        y += dy * ds;
        z += dz * ds;
      }
      // Keep the middle of the strip in the middle of the box.
      const m = at[POINTS >> 1];
      at.forEach(([px, py, pz, dx, dy, dz, roll, u], i) => {
        // "Up" at right angles to the strip, then rolled around it.
        const level = Math.hypot(dx, dz) || 1;
        const ux = (-dx * dy) / level, uy = level, uz = (-dz * dy) / level;
        const sx = dy * uz - dz * uy, sy = dz * ux - dx * uz, sz = dx * uy - dy * ux;
        const cr = Math.cos(roll), sr = Math.sin(roll);
        const vx = ux * cr + sx * sr, vy = uy * cr + sy * sr, vz = uz * cr + sz * sr;
        for (let k = 0; k < 2; k++) {
          spine.set([px - m[0], py - m[1], pz - m[2], u], (i * 2 + k) * 4);
          across.set([vx, vy, vz], (i * 2 + k) * 3);
          facing.set([dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx], (i * 2 + k) * 3);
        }
      });
    };

    return {
      key(name) {
        if (name !== "ArrowLeft" && name !== "ArrowRight") return false;
        nudge += name === "ArrowRight" ? 1 : -1;
        return true;
      },
      draw(f) {
        if (!ready) return;
        if (f.still) {
          offset += nudge;
          nudge = velocity = strain = 0;
        } else {
          if (nudge) {
            const by = nudge * (1 - Math.exp(-f.dt * 8));
            offset += by;
            nudge = Math.abs(nudge) < 0.002 ? 0 : nudge - by;
          }
          if (!drag) {
            velocity += ((root.matches(":focus-visible") ? 0 : speed) - velocity) * (1 - Math.exp(-f.dt * 1.7));
            offset += velocity * f.dt;
          }
          strain += (clamp(velocity / 7, -1, 1) - strain) * (1 - Math.exp(-f.dt * 5));
        }
        const unit = Math.min(f.height * 0.3, f.width * 0.3);
        // Long enough that its ends stay out of sight, even when it is pulled tight.
        shape(f.time, Math.min(28, (f.width / unit) * 1.7 + 4));
        buffers.forEach((made, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, made);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, strips[i]);
        });
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        set("uView", [f.width, f.height]);
        set("uUnit", unit);
        set("uTall", tall);
        set("uCount", sources.length);
        set("uOffset", offset);
        set("uFog", f.colors.background.rgb);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, POINTS * 2);
      },
      dispose() {
        events.abort();
        delete root.dataset.painted;
        p.dispose();
      },
    };
  };

export function FilmStrip({ label, frames, curl = 0.7, speed = 0.18, edgeText = "", className }: FilmStripProps) {
  const sources = frames.map((f) => f.src).join("\n");
  const setup = React.useMemo(() => run(sources.split("\n"), curl, speed, edgeText), [sources, curl, speed, edgeText]);
  return (
    <Scene label={label} setup={setup} drag className={cn("h-[34rem] w-full rounded-none bg-background", className)}>
      <style href="sd-film-strip" precedence="default">{`[data-painted] > .sd-film-list { opacity: 0; }`}</style>
      {/* The pictures as a plain row: what screen readers read, and what shows until the film is ready. */}
      <ul className="sd-film-list pointer-events-none absolute inset-0 flex items-center gap-4 overflow-hidden">
        {frames.map((frame) => (
          <li key={frame.src} className="w-72 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={frame.src} alt={frame.alt} crossOrigin="anonymous" className="aspect-3/2 w-full rounded-ui object-cover" />
          </li>
        ))}
      </ul>
    </Scene>
  );
}
