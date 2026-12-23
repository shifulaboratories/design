"use client";
/**
 * ClothImage: a picture printed on fabric that hangs from pegs, moves in the wind and can be pulled about.
 *
 * Use when: a poster, artwork, flag or campaign picture should feel like a real object you want to touch.
 *
 * Usage:
 * ```tsx
 * <ClothImage src="/posters/summer.jpg" alt="Summer festival poster" ratio={4 / 5} pins="pegs" wind={0.5} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { imageTexture, loadImage } from "@/lib/textures";

export type ClothImageProps = {
  src: string;
  alt: string;
  /** Width divided by height of the cloth. The picture is cropped to fit. */
  ratio?: number;
  /** Where it is held: four pegs along the top, the two top corners, or the left edge like a flag. */
  pins?: "pegs" | "corners" | "flag";
  /** Strength of the wind, 0 to 1. */
  wind?: number;
  /** Let people grab the cloth and pull it. */
  grab?: boolean;
  className?: string;
};

const vertex = `
layout(location = 0) in vec3 at; layout(location = 1) in vec3 normal; layout(location = 2) in vec2 uv;
uniform vec2 uView; uniform float uUnit; uniform vec3 uShift;
out vec3 vNormal; out vec2 vUv; out float vDeep;
void main() {
  vec3 p = at + uShift;
  float near = 5.2 / (5.2 - p.z);
  vNormal = normal; vUv = uv; vDeep = p.z;
  gl_Position = vec4(p.xy * near * uUnit * 2.0 / uView, -p.z * 0.3, 1.0);
}`;

const fragment = `
uniform sampler2D uPicture; uniform vec2 uShape; uniform float uShadow;
in vec3 vNormal; in vec2 vUv; in float vDeep; out vec4 color;
void main() {
  if (uShadow > 0.0) { color = vec4(0.0, 0.0, 0.0, uShadow); return; }
  vec2 k = uShape.x > uShape.y ? vec2(1.0, uShape.y / uShape.x) : vec2(uShape.x / uShape.y, 1.0);
  vec2 uv = (vUv - 0.5) * k + 0.5;
  vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
  vec3 ink = texture(uPicture, uv).rgb;
  // The back shows the print faintly through the weave.
  if (!gl_FrontFacing) ink = mix(texture(uPicture, uv, 3.0).rgb, vec3(0.93), 0.55);
  vec3 light = normalize(vec3(-0.55, 0.6, 0.75));
  float lit = dot(n, light);
  vec3 c = ink * (0.36 + 0.86 * max(lit, 0.0) + 0.1 * n.y);
  // Satin sheen along the folds.
  float sheen = pow(max(dot(reflect(-light, n), vec3(0.0, 0.0, 1.0)), 0.0), 14.0);
  c += sheen * 0.22 + pow(1.0 - abs(n.z), 3.0) * 0.12;
  vec2 hem = min(vUv, 1.0 - vUv) * vec2(uShape.x, 1.0);
  c *= 1.0 - 0.16 * (1.0 - smoothstep(0.012, 0.016, min(hem.x, hem.y)));
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** A sheet of points joined by springs that only pull. Positions are x, y, z with the sheet 2 units tall. */
function createSheet(ratio: number, pins: "pegs" | "corners" | "flag") {
  const rows = 40;
  const columns = Math.max(12, Math.min(64, Math.round(rows * ratio)));
  const w = columns + 1;
  const count = w * (rows + 1);
  const now = new Float32Array(count * 3);
  const before = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const held = new Uint8Array(count);
  const faces = new Uint16Array(columns * rows * 6);
  const links: number[] = [];
  const lengths: number[] = [];
  const pegs = new Set([0, Math.round(columns / 3), Math.round((columns * 2) / 3), columns]);

  for (let j = 0, i = 0, k = 0; j <= rows; j++)
    for (let c = 0; c <= columns; c++, i++) {
      const u = c / columns;
      const v = j / rows;
      // Start slightly gathered, so it drapes instead of hanging like a board.
      now.set([(u - 0.5) * 2 * ratio * (pins === "flag" ? 1 : 0.95), 1 - v * 2, Math.sin(u * 19) * 0.03 * (0.4 + v)], i * 3);
      uvs.set([u, v], i * 2);
      held[i] = pins === "flag" ? +(c === 0 && j % 8 === 0) : +(j === 0 && (pins === "pegs" ? pegs.has(c) : c % columns === 0));
      if (c < columns && j < rows) {
        faces.set([i, i + w, i + 1, i + 1, i + w, i + w + 1], k);
        k += 6;
      }
      const join = (dc: number, dj: number) => {
        if (c + dc < 0 || c + dc > columns || j + dj > rows) return;
        links.push(i, i + dj * w + dc);
        lengths.push(Math.hypot((dc / columns) * 2 * ratio, (dj / rows) * 2));
      };
      join(1, 0);
      join(0, 1);
      join(1, 1);
      join(-1, 1);
      join(3, 0);
      join(0, 3);
    }
  before.set(now);
  const pairs = Uint16Array.from(links);
  const rest = Float32Array.from(lengths);

  const shape = () => {
    for (let j = 0, i = 0; j <= rows; j++)
      for (let c = 0; c <= columns; c++, i++) {
        const l = (c ? i - 1 : i) * 3, r = (c < columns ? i + 1 : i) * 3, u = (j ? i - w : i) * 3, d = (j < rows ? i + w : i) * 3;
        const ax = now[r] - now[l], ay = now[r + 1] - now[l + 1], az = now[r + 2] - now[l + 2];
        const bx = now[u] - now[d], by = now[u + 1] - now[d + 1], bz = now[u + 2] - now[d + 2];
        const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
        const len = Math.hypot(x, y, z) || 1;
        normals[i * 3] = x / len;
        normals[i * 3 + 1] = y / len;
        normals[i * 3 + 2] = z / len;
      }
  };
  shape();

  const hand = { point: -1, x: 0, y: 0, vx: 0, vy: 0, push: 0 };
  const step = (time: number, wind: number) => {
    const dt2 = 1 / 3600;
    const gust = wind * (1 + 0.5 * Math.sin(time * 0.53) + 0.3 * Math.sin(time * 1.31 + 2));
    for (let i = 0; i < count; i++) {
      if (held[i]) continue;
      const k = i * 3;
      const x = now[k], y = now[k + 1], z = now[k + 2];
      // Wind pushes along the way each patch faces, in waves that travel across the sheet.
      const blow = (2.2 + 5.5 * Math.sin(time * 2.1 - x * 2.4 + y * 1.3) + 2.6 * Math.sin(time * 3.7 + x * 4.3 + y * 2.9)) * gust;
      const across = (pins === "flag" ? 9 : 1.6 * Math.sin(time * 0.7)) * gust;
      const face = normals[k + 2] * blow + normals[k] * across;
      let fx = normals[k] * face + (pins === "flag" ? across : 0);
      let fy = normals[k + 1] * face - (pins === "flag" ? 2 : 4.6);
      let fz = normals[k + 2] * face;
      if (hand.push > 0) {
        const near = Math.exp(-((x - hand.x) ** 2 + (y - hand.y) ** 2) * 9) * hand.push;
        fx += hand.vx * near * 7;
        fy += hand.vy * near * 7;
        fz -= Math.min(4, Math.hypot(hand.vx, hand.vy)) * near * 13;
      }
      now[k] = x + (x - before[k]) * 0.984 + fx * dt2;
      now[k + 1] = y + (y - before[k + 1]) * 0.984 + fy * dt2;
      now[k + 2] = z + (z - before[k + 2]) * 0.984 + fz * dt2;
      before[k] = x;
      before[k + 1] = y;
      before[k + 2] = z;
    }
    for (let round = 0; round < 9; round++) {
      if (hand.point >= 0) {
        // Whoever grabs a patch holds its neighbours a little too, so it doesn't pull to a spike.
        for (let j = -2; j <= 2; j++)
          for (let c = -2; c <= 2; c++) {
            const i = hand.point + j * w + c;
            if (i < 0 || i >= count || held[i] || Math.abs((i % w) - (hand.point % w)) > 2) continue;
            const pull = Math.exp(-(j * j + c * c) * 0.45);
            const k = i * 3;
            now[k] += (hand.x + ((c / columns) * 2 * ratio) - now[k]) * pull;
            now[k + 1] += (hand.y - (j / rows) * 2 - now[k + 1]) * pull;
            now[k + 2] += (0.45 - now[k + 2]) * pull * 0.3;
          }
      }
      for (let n = 0; n < rest.length; n++) {
        const i = pairs[n * 2], o = pairs[n * 2 + 1], a = i * 3, b = o * 3;
        const dx = now[b] - now[a], dy = now[b + 1] - now[a + 1], dz = now[b + 2] - now[a + 2];
        const far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        // Fabric resists stretching much more than folding.
        const stiff = far > rest[n] ? 0.5 : n % 6 > 3 ? 0.02 : 0.12;
        const move = ((far - rest[n]) / far) * stiff;
        const ma = held[i] ? 0 : held[o] ? 2 : 1, mb = held[o] ? 0 : held[i] ? 2 : 1;
        now[a] += dx * move * ma;
        now[a + 1] += dy * move * ma;
        now[a + 2] += dz * move * ma;
        now[b] -= dx * move * mb;
        now[b + 1] -= dy * move * mb;
        now[b + 2] -= dz * move * mb;
      }
    }
    shape();
  };
  const nearest = (x: number, y: number) => {
    let best = -1;
    let least = 0.06;
    for (let i = 0; i < count; i++) {
      const far = (now[i * 3] - x) ** 2 + (now[i * 3 + 1] - y) ** 2;
      if (far < least && !held[i]) [best, least] = [i, far];
    }
    return best;
  };
  return { now, normals, uvs, faces, hand, step, nearest };
}

const hang =
  (src: string, ratio: number, pins: "pegs" | "corners" | "flag", wind: number, grab: boolean): SceneSetup =>
  (canvas, root, redraw) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    const sheet = createSheet(ratio, pins);
    const { hand } = sheet;
    let shape = 0;
    let left = 0;
    let clock = 4;
    let settled = false;
    let last = { x: 0, y: 0 };
    loadImage(src).then((image) => {
      if (gl.isContextLost()) return;
      imageTexture(gl, image);
      shape = image.naturalWidth / image.naturalHeight;
      root.dataset.painted = "";
      redraw();
    }, () => {});

    const buffer = (slot: number, size: number, data: Float32Array, usage: number) => {
      const made = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, made);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0);
      return made;
    };
    const points = buffer(0, 3, sheet.now, gl.DYNAMIC_DRAW);
    const facing = buffer(1, 3, sheet.normals, gl.DYNAMIC_DRAW);
    buffer(2, 2, sheet.uvs, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sheet.faces, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    /** Pixels per unit, so the sheet leaves room around it to blow about. */
    const unit = (f: Pick<SceneFrame, "width" | "height">) => Math.min(f.height * 0.41, (f.width * 0.41) / ratio);
    const place = (x: number, y: number, box: { width: number; height: number }) => ({ x: (x - box.width / 2) / unit(box), y: (box.height / 2 - y) / unit(box) });
    const events = new AbortController();
    if (grab) {
      root.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || (e.target instanceof Element && e.target.closest("button, a"))) return;
        const box = root.getBoundingClientRect();
        Object.assign(hand, place(e.clientX - box.left, e.clientY - box.top, box));
        last = { x: hand.x, y: hand.y };
        hand.point = sheet.nearest(hand.x, hand.y);
        if (hand.point >= 0) root.setPointerCapture(e.pointerId);
      }, { signal: events.signal });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
        root.addEventListener(type, () => void (hand.point = -1), { signal: events.signal });
    }

    return {
      draw(f) {
        if (!shape) return;
        if (f.still) {
          // Let the wind work on it for a few seconds, then hold that moment.
          if (!settled) for (let i = 0; i < 150; i++) sheet.step((clock += 1 / 60), Math.max(wind, 0.25));
        } else {
          const at = place(f.pointer.x, f.pointer.y, f);
          if (f.dt) {
            hand.vx = (at.x - last.x) / f.dt;
            hand.vy = (at.y - last.y) / f.dt;
          }
          last = at;
          hand.push = hand.point < 0 && f.pointer.inside ? f.pointer.over : 0;
          Object.assign(hand, at);
          left += f.dt;
          for (; left >= 1 / 60; left -= 1 / 60) sheet.step((clock += 1 / 60), wind);
        }
        settled = true;
        gl.bindBuffer(gl.ARRAY_BUFFER, points);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sheet.now);
        gl.bindBuffer(gl.ARRAY_BUFFER, facing);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sheet.normals);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        set("uView", [f.width, f.height]);
        set("uUnit", unit(f));
        set("uShape", [ratio, shape]);
        // A soft shadow on the wall: the same sheet, faint, a few times over.
        gl.disable(gl.DEPTH_TEST);
        set("uShadow", 0.022);
        for (let i = 0; i < 6; i++) {
          set("uShift", [0.07 + i * 0.016, -0.07 - i * 0.022, -0.3 - i * 0.05]);
          gl.drawElements(gl.TRIANGLES, sheet.faces.length, gl.UNSIGNED_SHORT, 0);
        }
        gl.enable(gl.DEPTH_TEST);
        set("uShadow", 0);
        set("uShift", [0, 0, 0]);
        gl.drawElements(gl.TRIANGLES, sheet.faces.length, gl.UNSIGNED_SHORT, 0);
      },
      dispose() {
        events.abort();
        delete root.dataset.painted;
        p.dispose();
      },
    };
  };

export function ClothImage({ src, alt, ratio = 0.8, pins = "pegs", wind = 0.5, grab = true, className }: ClothImageProps) {
  const setup = React.useMemo(() => hang(src, ratio, pins, wind, grab), [src, ratio, pins, wind, grab]);
  return (
    <Scene
      setup={setup}
      className={cn("grid aspect-square w-full place-items-center", grab && "cursor-grab touch-pan-y select-none active:cursor-grabbing", className)}
    >
      {/* Real picture for screen readers, slow connections and browsers without WebGL. The cloth covers for it once painted. */}
      <style href="sd-cloth-image" precedence="default">{`[data-painted] > .sd-cloth-picture { opacity: 0; }`}</style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        draggable={false}
        style={{ aspectRatio: ratio }}
        className="sd-cloth-picture pointer-events-none max-h-[82%] w-[82%] object-cover"
      />
    </Scene>
  );
}
