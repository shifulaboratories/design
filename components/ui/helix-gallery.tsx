"use client";
/**
 * HelixGallery: pictures wound around an invisible column in a rising spiral. Drag it and they climb or sink along the thread.
 *
 * Use when: a hero or portfolio should show a lot of work at once as one moving object, not a grid.
 *
 * Usage:
 * ```tsx
 * <HelixGallery
 *   label="Studio work"
 *   items={[
 *     { src: "/work/harbour.jpg", alt: "A harbour at dusk" },
 *     { src: "/work/alder.jpg", alt: "Alder trees in fog" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, rotate, type SceneSetup } from "@/lib/scene";
import { loadLayers } from "@/lib/textures";

export type HelixGalleryProps = {
  /** Name of the gallery for screen readers. */
  label: string;
  /** Six to twelve pictures look best. They repeat along the spiral. */
  items: { src: string; alt: string }[];
  /** Pictures in one full turn. */
  perTurn?: number;
  /** Width divided by height of a picture. */
  ratio?: number;
  /** Idle turn, in radians per second. */
  speed?: number;
  /** Content behind the spiral, like a big headline. */
  children?: React.ReactNode;
  className?: string;
};

const SEGMENTS = 20;

const vertex = `
uniform vec2 uView; uniform vec4 uPanel; uniform vec3 uTurn; uniform float uUnit;
out vec2 vUv; out float vDeep, vFace; out float vHigh;
void main() {
  // A strip of quads bent around the column, following the rise of the thread.
  vec2 uv = vec2(float(gl_VertexID / 2) / ${SEGMENTS}.0, float(gl_VertexID % 2));
  float angle = uPanel.x + (uv.x - 0.5) * uPanel.y;
  vec3 p = vec3(sin(angle), angle * uTurn.x + (0.5 - uv.y) * uPanel.z, cos(angle));
  vHigh = p.y;
  float c = cos(uTurn.y), s = sin(uTurn.y);
  vec3 n = vec3(sin(angle), 0.0, cos(angle));
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  vFace = n.z;
  float near = 4.2 / (4.2 - p.z);
  vUv = uv; vDeep = p.z;
  gl_Position = vec4(p.xy * near * uUnit * 2.0 / uView, -p.z * 0.4, 1.0);
}`;

const fragment = `
precision highp sampler2DArray;
uniform sampler2DArray uPictures; uniform vec4 uPanel; uniform float uShape, uReach; uniform vec3 uFog;
in vec2 vUv; in float vDeep, vFace, vHigh; out vec4 color;
void main() {
  vec2 q = abs(vUv - 0.5) * vec2(uShape, 1.0) - vec2(uShape, 1.0) * 0.5 + 0.045;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.045, soft = max(fwidth(d), 0.0001);
  float a = 1.0 - smoothstep(-soft, soft, d);
  vec3 c = gl_FrontFacing ? texture(uPictures, vec3(vUv, uPanel.w)).rgb : texture(uPictures, vec3(vUv, uPanel.w), 2.5).rgb * 0.62;
  // Light from the front, and distance fades into the page.
  if (gl_FrontFacing) c *= 0.78 + 0.26 * smoothstep(0.0, 1.0, vFace);
  c = mix(c, uFog, smoothstep(0.9, -1.2, vDeep) * 0.62);
  a *= smoothstep(uReach, uReach * 0.62, abs(vHigh));
  color = vec4(c * a, a);
}`;

const wind =
  (sources: string[], perTurn: number, ratio: number): SceneSetup =>
  (canvas, root, redraw) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    const step = (Math.PI * 2) / perTurn;
    const width = step * 0.88;
    const height = width / ratio;
    /** Height gained per radian: one turn clears the row below it. */
    const rise = (height * 1.16) / (Math.PI * 2);
    let ready = false;
    let entered = 0;
    loadLayers(gl, sources, { width: Math.round(640 * Math.min(1, ratio)), height: Math.round(640 / Math.max(1, ratio)) }, () => {
      ready = true;
      root.dataset.painted = "";
      redraw();
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    return {
      draw(f) {
        if (!ready) return;
        entered = f.still ? 1 : entered + (1 - entered) * (1 - Math.exp(-f.dt * 2.2));
        const unit = Math.min(f.width * 0.36, f.height * 0.46);
        // Half the height in view, in column widths, plus a little for the tilt.
        const reach = (f.height / unit) * 0.5 + 0.35;
        // Unwinds into place the first time it is seen.
        const yaw = f.yaw - (1 - entered) * 2.4;
        const tilt = f.pitch + (f.still ? 0 : ((f.pointer.y / f.height - 0.5) * f.pointer.over) * 0.16);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        set("uView", [f.width, f.height]);
        set("uUnit", unit * (0.8 + 0.2 * entered));
        set("uTurn", [rise, tilt, 0]);
        set("uShape", ratio);
        set("uReach", reach);
        set("uFog", f.colors.background.rgb);

        // Pictures slide along one fixed thread, so turning and climbing are the same movement.
        const ends = Math.ceil((reach + height) / rise / step);
        const first = Math.round(-yaw / step);
        const panels: { angle: number; layer: number; deep: number }[] = [];
        for (let i = first - ends; i <= first + ends; i++) {
          const angle = i * step + yaw;
          const [, , deep] = rotate(Math.sin(angle), angle * rise, Math.cos(angle), 0, tilt);
          panels.push({ angle, deep, layer: ((i % sources.length) + sources.length) % sources.length });
        }
        // Far ones first, so the rounded corners blend over what is behind them.
        panels.sort((a, b) => a.deep - b.deep);
        for (const panel of panels) {
          set("uPanel", [panel.angle, width, height, panel.layer]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2);
        }
      },
      dispose() {
        delete root.dataset.painted;
        p.dispose();
      },
    };
  };

export function HelixGallery({ label, items, perTurn = 7, ratio = 0.8, speed = 0.16, children, className }: HelixGalleryProps) {
  const sources = items.map((i) => i.src).join("\n");
  const setup = React.useMemo(() => wind(sources.split("\n"), perTurn, ratio), [sources, perTurn, ratio]);
  return (
    <Scene label={label} setup={setup} drag spin={speed} yaw={0.35} pitch={0.2} maxPitch={0.55} className={cn("h-[40rem] w-full rounded-none bg-background text-foreground", className)}>
      {children && <div className="absolute inset-0 -z-20 grid place-items-center">{children}</div>}
      <style href="sd-helix-gallery" precedence="default">{`[data-painted] > .sd-helix-list { opacity: 0; }`}</style>
      {/* The pictures as a plain row: what screen readers read, and what shows until the spiral is ready. */}
      <ul className="sd-helix-list pointer-events-none absolute inset-0 flex items-center justify-center gap-4 overflow-hidden">
        {items.map((item) => (
          <li key={item.src} className="w-48 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt={item.alt} crossOrigin="anonymous" style={{ aspectRatio: ratio }} className="w-full rounded-ui object-cover" />
          </li>
        ))}
      </ul>
    </Scene>
  );
}
