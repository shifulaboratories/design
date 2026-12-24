"use client";
/**
 * Keyboard3d: a solid 3D keyboard that types your headline, then lets visitors type on it with their own keys.
 *
 * Use when: launching a developer tool, writing app or shortcut-driven product, or anything people type into.
 *
 * Usage:
 * ```tsx
 * <Keyboard3d text="Type less. Ship more." />
 * ```
 */
import * as React from "react";
import { clamp } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Scene, createProgram, follow, mix, type SceneColor, type SceneFrame, type SceneSetup } from "@/lib/scene";

export type Keyboard3dProps = {
  /** The headline. The keyboard types it out once it is on screen. */
  text: string;
  as?: "h1" | "h2" | "h3";
  /** Shown under the headline. */
  description?: string;
  /** Set to false to hold the typing, then to true when it should start. */
  typing?: boolean;
  /** A ref from 0 to 1 that pops the keys off, up and out of the picture. The case fades, so you can draw what is inside behind it. */
  open?: React.RefObject<number>;
  /** Sets the keyboard inside a larger scene: gets the turn it would use and returns a view matrix, 16 numbers by column. */
  camera?: (frame: SceneFrame, yaw: number, pitch: number) => Float32Array | null;
  /** Longest text a visitor can type before it starts over. */
  maxLength?: number;
  /** Called with everything typed so far. */
  onType?: (text: string) => void;
  className?: string;
};

export type KeyboardKey = { id: string; legend: string; x: number; z: number; w: number; tone: 0 | 1 | 2 };

type Row = [id: string, legend: string, width: number, tone?: 1 | 2];
const rows: Row[][] = [
  [["escape", "esc", 1, 2], ..."qwertyuiop".split("").map((c): Row => [c, c.toUpperCase(), 1]), ["backspace", "⌫", 1, 1]],
  [["tab", "tab", 1.25, 1], ..."asdfghjkl".split("").map((c): Row => [c, c.toUpperCase(), 1]), ["enter", "return", 1.75, 2]],
  [["shift", "shift", 1.75, 1], ..."zxcvbnm,.".split("").map((c): Row => [c, c.toUpperCase(), 1]), ["/", "?", 1.25, 1]],
  [["control", "ctrl", 1.25, 1], ["alt", "alt", 1.25, 1], ["meta", "⌘", 1.5, 1], [" ", "", 4], ["-", "–", 1.5, 1], ["arrowleft", "←", 1.25, 1], ["arrowright", "→", 1.25, 1]],
];
const WIDE = 12;
/** Where every key sits: `x` and `z` are its middle, `w` its width, in key widths. */
export const keyboardKeys: KeyboardKey[] = rows.flatMap((row, r) => {
  let x = -WIDE / 2;
  return row.map(([id, legend, w, tone = 0]) => {
    const key: KeyboardKey = { id, legend, x: x + w / 2, z: r - 1.5, w, tone: tone as KeyboardKey["tone"] };
    x += w;
    return key;
  });
});
const keys = keyboardKeys;
/** Characters that share a key, like ! on the 1 key. Anything else still types, without a key moving. */
const sharing: Record<string, string> = { "<": ",", ">": ".", "?": "/", "!": "/", _: "-", "—": "-", "'": ",", ":": "." };

// One rounded cap, reused for every key and the case. Each ring of points is (height, inset, corner radius, tilt of its normal).
const CORNER = 6;
const rings = [
  [0, 0, 0.12, 0],
  [0.34, 0.045, 0.13, 0.12],
  [0.52, 0.075, 0.14, 0.3],
  [0.585, 0.1, 0.13, 0.85],
  [0.61, 0.14, 0.11, 1.35],
  [0.6, 0.24, 0.06, 1.5],
  [0.575, 0.5, 0.0, 1.57],
];
function capMesh() {
  const points: number[] = [];
  const index: number[] = [];
  const around = 4 * (CORNER + 1);
  for (const [y, inset, radius, tilt] of rings)
    for (let c = 0; c < 4; c++)
      for (let i = 0; i <= CORNER; i++) {
        const a = ((c + i / CORNER) * Math.PI) / 2;
        const sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1;
        // sx, sz, inset, y, offset x, offset z, normal
        points.push(sx, sz, inset + radius, y, Math.cos(a) * radius, Math.sin(a) * radius, Math.cos(a) * Math.cos(tilt), Math.sin(tilt), Math.sin(a) * Math.cos(tilt));
      }
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < around; i++) {
      const a = r * around + i, b = r * around + ((i + 1) % around);
      index.push(a, a + around, b, b, a + around, b + around);
    }
  const last = (rings.length - 1) * around;
  for (let i = 1; i < around - 1; i++) index.push(last, last + i, last + i + 1);
  return { points: new Float32Array(points), index: new Uint16Array(index) };
}

const vertex = `
layout(location=0) in vec4 aShape; layout(location=1) in vec2 aOut; layout(location=2) in vec3 aNormal;
layout(location=3) in vec4 aPlace; layout(location=4) in vec4 aLook;
uniform vec2 uView; uniform vec4 uTurn; uniform vec3 uLens; uniform mat4 uCamera; uniform float uPlaced;
out vec3 vAt, vNormal; out vec2 vLocal; flat out vec4 vLook; flat out vec2 vHalf;
void main() {
  // aPlace: x, z, half width, half depth. aLook: kind, press, letter, height.
  vec2 halfSize = aPlace.zw;
  float inset = aLook.x > 3.5 ? aShape.z : min(aShape.z, min(halfSize.x, halfSize.y));
  if (aLook.x > 3.5 && aShape.z >= 0.5) inset = min(halfSize.x, halfSize.y);
  vec2 local = aShape.xy * max(halfSize - inset, 0.0) + aOut;
  float y = aLook.x > 3.5 ? (aShape.w / 0.61 - 1.0) * aLook.w : aShape.w * aLook.w - aLook.y * 0.3 + 0.05;
  if (aLook.x > 4.5) { local = aShape.xy * halfSize; y = -1.02; }
  vec3 p = vec3(aPlace.x + local.x, y, aPlace.y + local.y);
  vAt = p; vLocal = local; vLook = aLook; vHalf = halfSize;
  vNormal = aNormal;
  if (uPlaced > 0.5) { gl_Position = uCamera * vec4(p, 1.0); return; }
  p.xz = vec2(p.x * uTurn.x + p.z * uTurn.y, p.z * uTurn.x - p.x * uTurn.y);
  p.yz = vec2(p.y * uTurn.z - p.z * uTurn.w, p.y * uTurn.w + p.z * uTurn.z);
  float depth = uLens.x - p.z;
  gl_Position = vec4(p.x * uLens.y / uView.x * uView.y, p.y * uLens.y + uLens.z * depth, (depth - uLens.x) * 0.5 * 0.1 * depth, depth);
}`;

const fragment = `
uniform vec4 uTurn; uniform vec3 uKey, uMod, uAccent, uCase, uInk, uInk2, uGlow, uShade; uniform vec4 uRipple[8];
uniform sampler2D uLetters; uniform float uDark; uniform vec2 uCanvas; uniform float uOpen;
in vec3 vAt, vNormal; in vec2 vLocal; flat in vec4 vLook; flat in vec2 vHalf;
out vec4 color;
float slab(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float glow(vec2 p) {
  float g = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 w = uRipple[i];
    if (w.w <= 0.0) continue;
    float far = length(p - w.xy), front = w.z * 7.0;
    g += w.w * (exp(-pow((far - front) * 1.5, 2.0)) * 0.9 + exp(-far * 1.7) * exp(-w.z * 5.0) * 1.6);
  }
  return g;
}
void main() {
  if (vLook.x > 4.5) {
    // The desk: a soft shadow, and light spilling out from under the case.
    float d = slab(vAt.xz, vec2(6.35, 2.36), 0.5);
    float shadow = exp(-max(d, 0.0) * 1.9) * mix(0.34, 0.6, uDark) + exp(-max(d, 0.0) * 7.0) * 0.3;
    float light = exp(-max(d, 0.0) * 1.3) * (0.16 + min(glow(vAt.xz), 1.0) * 0.8);
    shadow *= 1.0 - light * 0.6;
    color = vec4(uShade * shadow + uGlow * light, shadow + light * 0.5);
    float edge = smoothstep(1.0, 0.6, length(vLocal / vHalf));
    // Fade out before the canvas ends, so the light never shows a straight edge.
    vec2 rim = min(gl_FragCoord.xy, uCanvas - gl_FragCoord.xy) / uCanvas;
    edge *= smoothstep(0.0, 0.16, rim.x) * smoothstep(0.0, 0.16, rim.y);
    color *= edge * max(0.0, 1.0 - uOpen * 6.0);
    return;
  }
  float solid = vLook.x > 3.5 ? max(0.0, 1.0 - uOpen * 9.0) : 1.0;
  if (solid <= 0.0) discard;
  vec3 n = normalize(vNormal);
  vec3 base = vLook.x < 0.5 ? uKey : vLook.x < 1.5 ? uMod : vLook.x < 2.5 ? uAccent : uCase;
  // Where the viewer is, undone from the turn, for highlights.
  vec3 eye = vec3(0.0, uTurn.w, uTurn.z);
  eye = vec3(-eye.z * uTurn.y, eye.y, eye.z * uTurn.x);
  vec3 sun = normalize(vec3(-0.45, 0.85, 0.35));
  float lit = max(dot(n, sun), 0.0);
  float fill = max(dot(n, normalize(vec3(0.8, 0.35, 0.5))), 0.0);
  float shine = pow(max(dot(n, normalize(sun + eye)), 0.0), 46.0);
  bool cap = vLook.x < 3.5;
  float open = cap ? mix(0.36, 1.0, smoothstep(-0.05, 0.5, vAt.y)) : 1.0;
  vec3 c = base * (0.4 + lit * 0.62 + fill * 0.2) * open;
  if (cap && n.y > 0.75) {
    // Dished top: a hint of shade on the near side.
    c *= 1.0 + 0.07 * (-vLocal.y / vHalf.y);
    vec2 uv = vec2(vLocal.x / 0.5, (vLocal.y + 0.02) / 0.5) * 0.5 + 0.5;
    if (vLook.z >= 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      vec2 cell = vec2(mod(vLook.z, 8.0), floor(vLook.z / 8.0));
      float ink = texture(uLetters, (cell + uv) / 8.0).r;
      c = mix(c, vLook.x > 1.5 ? uInk2 : uInk, ink);
    }
  }
  float g = glow(vAt.xz);
  float low = cap ? 1.0 - smoothstep(0.0, 0.42, vAt.y) : smoothstep(0.6, 0.95, n.y);
  c += uGlow * min(g, 1.4) * low * 0.95;
  c += uGlow * max(vLook.y, 0.0) * (cap ? 0.12 : 0.0);
  c += shine * (cap ? 0.2 : 0.28) + pow(1.0 - max(dot(n, eye), 0.0), 4.0) * 0.12;
  color = vec4(c, 1.0) * solid;
}`;

const light = ({ rgb: [r, g, b] }: SceneColor) => 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
const scaled = ({ rgb }: SceneColor, by: number) => rgb.map((v) => v * by);

/** `show` gets the whole text after every change. */
const keyboard = (script: string, maxLength: number, show: (text: string) => void, open?: React.RefObject<number>, place?: Keyboard3dProps["camera"]): SceneSetup => (canvas, root, redraw) => {
  const made = createProgram(canvas, vertex, fragment);
  if (!made) return null;
  const { gl, set, program, dispose } = made;
  const opening = open && follow(open, redraw);

  const mesh = capMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW);
  ([[0, 4, 0], [1, 2, 16], [2, 3, 24]] as const).forEach(([at, size, offset]) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 36, offset);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);

  // Per key: x, z, half width, half depth, tone, press, letter, height. The desk and the case go first.
  const parts = new Float32Array((keys.length + 2) * 8);
  parts.set([0, 0, 13, 8, 5, 0, -1, 1, 0, 0, 6.35, 2.36, 4, 0, -1, 0.98]);
  keys.forEach((k, i) => parts.set([k.x, k.z, k.w / 2 - 0.045, 0.455, k.tone, 0, k.legend ? i : -1, 1], (i + 2) * 8));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, parts, gl.DYNAMIC_DRAW);
  ([[3, 0], [4, 16]] as const).forEach(([at, offset]) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, offset);
    gl.vertexAttribDivisor(at, 1);
  });

  let lettersFont = "";
  const drawLetters = (font: string) => {
    lettersFont = font;
    const cell = 128;
    const sheet = Object.assign(document.createElement("canvas"), { width: cell * 8, height: cell * 8 });
    const pen = sheet.getContext("2d")!;
    pen.fillStyle = "white";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    keys.forEach((k, i) => {
      pen.font = `500 ${k.legend.length > 1 ? 34 : 54}px ${font}`;
      pen.fillText(k.legend, ((i % 8) + 0.5) * cell, (Math.floor(i / 8) + 0.5) * cell);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  };

  const press = keys.map(() => 0);
  const held = keys.map(() => 0);
  const ripples = Array.from({ length: 8 }, () => ({ x: 0, z: 0, age: 9 }));
  let ripple = 0;
  let clock = 0;
  let line = "";
  const write = (next: string) => show((line = next));
  let typed = 0;
  let auto = true;
  let matrix: Float32Array | null = null;
  let lens = { cy: 1, sy: 0, cp: 1, sp: 0, far: 1, zoom: 1, lift: 0, aspect: 1 };

  const strike = (id: string) => {
    const at = keys.findIndex((k) => k.id === (sharing[id] ?? id));
    if (at < 0) return false;
    held[at] = 0.11;
    ripples[(ripple = (ripple + 1) % ripples.length)] = { x: keys[at].x, z: keys[at].z, age: 0 };
    return true;
  };
  const stopAuto = () => {
    if (!auto) return;
    auto = false;
    write("");
  };
  const enter = (raw: string) => {
    const id = raw.toLowerCase();
    if (raw.length > 1 && !keys.some((k) => k.id === id)) return false;
    stopAuto();
    strike(id);
    if (raw.length === 1 && /[a-z]/i.test(raw) && raw !== id) held[keys.findIndex((k) => k.id === "shift")] = 0.11;
    if (id === "backspace") write(line.slice(0, -1));
    else if (id === "escape" || id === "enter") write("");
    else if (raw.length === 1) write(line.length >= maxLength ? raw : line + raw);
    return true;
  };

  const hit = (x: number, z: number) => {
    const key = keys.find((k) => Math.abs(x - k.x) < k.w / 2 && Math.abs(z - k.z) < 0.5);
    if (key) enter(key.id);
  };
  // Which key is under a click: follow the line of sight down to the tops of the caps.
  const tap = (event: MouseEvent) => {
    const box = root.getBoundingClientRect();
    const u = ((event.clientX - box.left) / box.width) * 2 - 1, v = 1 - ((event.clientY - box.top) / box.height) * 2;
    if (matrix) {
      // Solve for the point on the caps' tops that the camera puts under the pointer.
      const m = matrix, y = 0.6;
      const [a, b, c] = [0, 8, 12].map((i) => m[i] - u * m[i + 3]), [d, e, g] = [1, 9, 13].map((i) => m[i] - v * m[i + 2]);
      const p = c + (m[4] - u * m[7]) * y, q = g + (m[5] - v * m[7]) * y, det = a * e - b * d;
      return hit((b * q - e * p) / det, (d * p - a * q) / det);
    }
    const { cy, sy, cp, sp, far, zoom, lift, aspect } = lens;
    const turn = (x: number, y: number, z: number) => {
      const y1 = y * cp + z * sp, z1 = z * cp - y * sp;
      return [x * cy - z1 * sy, y1, x * sy + z1 * cy];
    };
    const [ox, oy, oz] = turn(0, 0, far);
    const [dx, dy, dz] = turn((u * aspect) / zoom, (v - lift) / zoom, -1);
    const t = (0.6 - oy) / dy;
    const x = ox + dx * t, z = oz + dz * t;
    hit(x, z);
  };
  let from = { x: 0, y: 0 };
  const down = (event: PointerEvent) => (from = { x: event.clientX, y: event.clientY });
  const click = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < 6) tap(event);
  };
  root.addEventListener("pointerdown", down);
  root.addEventListener("click", click);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    draw(f) {
      if (f.still) opening?.still();
      const opened = open?.current ?? 0;
      set("uOpen", opened);
      if (opened >= 1) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return;
      }
      if (lettersFont !== f.font) drawLetters(f.font);
      if (!root.closest("[data-typing=false]")) clock += f.dt;
      if (f.still) {
        if (auto && f.dt === 0 && typed === 0) show(script);
      } else if (auto && clock > 0.7 + typed * 0.085 && typed < script.length) {
        const char = script[typed++];
        strike(char.toLowerCase());
        write(typed === 1 ? char : line + char);
      }

      const { surface, foreground, accent, background } = f.colors;
      const dark = light(background) < 0.2;
      const keyTone = dark ? mix(surface, foreground, 0.13) : mix(surface, { css: "", rgb: [1, 1, 1] }, 0.6);
      const modTone = dark ? mix(surface, foreground, 0.05) : mix(keyTone, foreground, 0.16);
      set("uKey", scaled(keyTone, 1.02));
      set("uMod", modTone.rgb);
      set("uAccent", accent.rgb);
      set("uCase", dark ? mix(background, foreground, 0.1).rgb : mix(foreground, surface, 0.12).rgb);
      set("uInk", foreground.rgb);
      set("uInk2", light(accent) > 0.18 ? [0.06, 0.06, 0.07] : [1, 1, 1]);
      set("uGlow", accent.rgb);
      set("uShade", dark ? [0, 0, 0] : scaled(foreground, 0.35));
      set("uDark", dark ? 1 : 0);

      for (let i = 0; i < keys.length; i++) {
        held[i] = Math.max(0, held[i] - f.dt);
        // A still picture shows one key half pressed.
        const goal = held[i] > 0 || (f.still && keys[i].id === "enter") ? 1 : 0;
        press[i] += (goal - press[i]) * (f.dt ? 1 - Math.exp(-f.dt * (goal ? 48 : 16)) : 1);
        // Opening starts in the middle and spreads. A key pops up faster and faster, and outwards a little.
        const k = keys[i], pop = opened > 0 ? clamp((opened - Math.hypot(k.x, k.z * 1.6) * 0.03) / 0.5) ** 2 : 0;
        parts[(i + 2) * 8] = k.x * (1 + pop * 0.5);
        parts[(i + 2) * 8 + 1] = k.z * (1 + pop * 0.5);
        parts[(i + 2) * 8 + 5] = press[i] - (pop * 9) / 0.3;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, parts);
      ripples.forEach((r, i) => {
        r.age += f.dt;
        set(`uRipple[${i}]`, [r.x, r.z, r.age, Math.max(0, 1 - r.age / 1.1)]);
      });
      if (f.still) set("uRipple[0]", [5.1, -0.5, 0.12, 1]);

      // It leans towards the pointer.
      const over = f.still ? 0 : f.pointer.over;
      const yaw = f.yaw + (f.pointer.x / f.width - 0.5) * 0.22 * over;
      const pitch = 0.92 + f.pitch + (f.pointer.y / f.height - 0.5) * 0.12 * over;
      const aspect = f.width / f.height;
      const zoom = 3.4;
      const far = Math.max(15, 24.5 / aspect);
      lens = { cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), far, zoom, lift: 0.06, aspect };
      set("uTurn", [lens.cy, lens.sy, lens.cp, lens.sp]);
      set("uLens", [far, zoom, lens.lift]);
      matrix = place?.(f, yaw, pitch) ?? null;
      set("uPlaced", matrix ? 1 : 0);
      if (matrix) gl.uniformMatrix4fv(gl.getUniformLocation(program, "uCamera"), false, matrix);
      set("uView", [f.width, f.height]);
      set("uCanvas", [canvas.width, canvas.height]);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, keys.length + 2);
    },
    // Tab presses its key and still moves on, so nobody gets stuck here.
    key: (key) => enter(key) && key !== "Tab",
    dispose() {
      opening?.stop();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("click", click);
      dispose();
    },
  };
};

export function Keyboard3d({ text, as: Heading = "h2", description, typing = true, open, camera, maxLength = 32, onType, className }: Keyboard3dProps) {
  const [shown, setShown] = React.useState(typing ? text : "");
  const report = React.useRef(onType);
  React.useEffect(() => {
    report.current = onType;
  });
  React.useEffect(() => {
    if (shown !== text) report.current?.(shown);
  }, [shown, text]);
  const setup = React.useMemo(() => keyboard(text, Math.max(maxLength, text.length), setShown, open, camera), [text, maxLength, open, camera]);

  return (
    <div data-typing={typing} className={cn("@container flex w-full flex-col items-center", className)}>
      <div className="relative z-10 flex flex-col items-center gap-3 px-5 text-center">
        <Heading className="display text-[clamp(2.25rem,1.4rem+3.6cqi,3.75rem)] text-balance">
          <span className="sr-only">{text}</span>
          {/* The full headline holds the space, so nothing below moves while it types. */}
          <span aria-hidden className="grid">
            <span className="invisible col-start-1 row-start-1">{text}</span>
            <span className="col-start-1 row-start-1 break-words whitespace-pre-wrap">
              {shown}
              <span className="ml-[0.06em] inline-block h-[0.78em] w-[0.07em] translate-y-[0.06em] bg-accent" />
            </span>
          </span>
        </Heading>
        {description && <p className="max-w-lg leading-relaxed text-pretty text-muted">{description}</p>}
      </div>
      <Scene
        label="Keyboard. Type to press its keys, or tap them."
        setup={setup}
        drag
        yaw={-0.2}
        maxPitch={0.42}
        className="-mt-4 h-[clamp(17rem,46cqi,31rem)] w-full max-w-6xl"
      />
    </div>
  );
}
