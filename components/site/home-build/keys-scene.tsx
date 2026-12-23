"use client";

/**
 * A keyboard you can type on, whose keys come off, float around and turn into the parts of a page. Its case
 * turns to face you and becomes the page's background.
 *
 * It looks like Keyboard3d from the library. That one can only throw its keys away, so this one draws its
 * own, each with its own place, turn, size and colour.
 */
import * as React from "react";
import { keyboardKeys as keys } from "@/components/ui/keyboard-3d";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, follow, mix, Scene, type SceneSetup } from "@/lib/scene";
import { apply, compose, isDark, spin, type Turn, type Vec3 } from "@/lib/solids";
import { ease, flightOf, PAGE } from "./flight";
import { keyboardLens, PITCH, spotIn, YAW, type Spot } from "./lens";

/** What a key turns into, in pixels on the stage. */
export type Landing = Spot & { radius: number; color: Vec3 };

/** Characters that share a key, like ? on the / key. Anything else still types, without a key moving. */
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
layout(location=3) in vec3 aAt; layout(location=4) in vec3 aX; layout(location=5) in vec3 aY; layout(location=6) in vec3 aZ;
layout(location=7) in vec4 aSize; layout(location=8) in vec4 aColor; layout(location=9) in vec4 aLook; layout(location=10) in vec2 aHome;
uniform vec2 uView; uniform vec4 uLens;
out vec3 vHome, vNormal; out vec2 vLocal; flat out vec4 vColor, vLook; flat out vec2 vHalf;
void main() {
  // aSize: half width, half depth, height, corner. aLook: kind (0 key, 1 case, 2 desk), press, letter, flatness.
  float least = min(aSize.x, aSize.y);
  float inset = aShape.z >= 0.5 && aLook.x > 0.5 ? least : min(aShape.z * aSize.w, least);
  vec2 local = aShape.xy * max(aSize.xy - inset, 0.0) + aOut * min(aSize.w, least / 0.14);
  float y = aLook.x > 0.5 ? (aShape.w / 0.61 - 1.0) * aSize.z : (aShape.w - 0.3) * aSize.z;
  vec3 normal = aNormal;
  // The case has a flat top, where the keys are dished.
  if (aLook.x > 0.5 && aShape.z >= 0.2) { y = 0.0; normal = vec3(0.0, 1.0, 0.0); }
  if (aLook.x > 1.5) { local = aShape.xy * aSize.xy; y = 0.0; }
  vLocal = local; vHalf = aSize.xy; vColor = aColor; vLook = aLook;
  vHome = vec3(aHome.x + local.x, aLook.x > 0.5 ? y : y + 0.35, aHome.y + local.y);
  mat3 turn = mat3(aX, aY, aZ);
  vNormal = turn * normal;
  vec3 p = turn * vec3(local.x, y, local.y) + aAt;
  // uLens: distance, pixels per unit at a distance of 1, and the pixel the camera looks through.
  float depth = uLens.x - p.z;
  vec2 middle = vec2(uLens.z / uView.x * 2.0 - 1.0, 1.0 - uLens.w / uView.y * 2.0);
  gl_Position = vec4(p.xy * uLens.y * 2.0 / uView + middle * depth, depth - uLens.x * 0.1, depth);
}`;

const fragment = `
uniform vec3 uInk, uInk2, uGlow, uShade, uSun, uFill, uEye; uniform vec4 uRipple[8];
uniform sampler2D uLetters; uniform float uDark;
in vec3 vHome, vNormal; in vec2 vLocal; flat in vec4 vColor, vLook; flat in vec2 vHalf;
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
  if (vLook.x > 1.5) {
    // The desk: a soft shadow, and light spilling out from under the case.
    float d = slab(vHome.xz, vec2(6.35, 2.36), 0.5);
    float shadow = exp(-max(d, 0.0) * 1.9) * mix(0.34, 0.6, uDark) + exp(-max(d, 0.0) * 7.0) * 0.3;
    float light = exp(-max(d, 0.0) * 1.3) * (0.16 + min(glow(vHome.xz), 1.0) * 0.8);
    shadow *= 1.0 - light * 0.6;
    color = vec4(uShade * shadow + uGlow * light, shadow + light * 0.5) * smoothstep(1.0, 0.6, length(vLocal / vHalf)) * vColor.a;
    return;
  }
  bool cap = vLook.x < 0.5;
  float flatness = vLook.w;
  vec3 n = normalize(vNormal);
  float lit = max(dot(n, uSun), 0.0), fill = max(dot(n, uFill), 0.0);
  float shine = pow(max(dot(n, normalize(uSun + uEye)), 0.0), 46.0);
  float open = cap ? mix(0.36, 1.0, smoothstep(-0.05, 0.5, vHome.y)) : 1.0;
  vec3 c = vColor.rgb * (0.4 + lit * 0.62 + fill * 0.2) * open;
  float top = cap ? smoothstep(0.7, 0.8, abs(n.z) + abs(n.y)) * step(0.5, vHome.y) : 0.0;
  if (top > 0.0) {
    vec2 uv = vec2(vLocal.x, vLocal.y + 0.02) + 0.5;
    if (vLook.z >= 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      vec2 cell = vec2(mod(vLook.z, 8.0), floor(vLook.z / 8.0));
      float ink = texture(uLetters, (cell + uv) / 8.0).r * (1.0 - smoothstep(0.0, 0.5, flatness));
      c = mix(c, dot(abs(vColor.rgb - uGlow), vec3(1.0)) < 0.06 ? uInk2 : uInk, ink);
    }
  }
  float g = glow(vHome.xz);
  float low = cap ? 1.0 - smoothstep(0.0, 0.42, vHome.y) : smoothstep(0.6, 0.95, n.y);
  c += uGlow * min(g, 1.4) * low * 0.95 + uGlow * max(vLook.y, 0.0) * (cap ? 0.12 : 0.0);
  c += shine * (cap ? 0.2 : 0.28) + pow(1.0 - max(dot(n, uEye), 0.0), 4.0) * 0.12;
  // By the time it lands it is the exact colour of what it turns into.
  color = vec4(mix(c, vColor.rgb, flatness), 1.0) * vColor.a;
}`;

const FLOATS = 26;
const light = ([r, g, b]: Vec3) => 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
const blend = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => lerp(v, b[i], t)) as Vec3;

export type KeysProps = {
  /** From 0, a keyboard, to 1, a page. */
  flight: React.RefObject<number>;
  /** Whether it may start typing. */
  typing: React.RefObject<boolean>;
  /** Marks where the keyboard goes. */
  spot: React.RefObject<HTMLElement | null>;
  /** What each key turns into, and the colour of the page. */
  landing: React.RefObject<{ keys: (Landing | null)[]; page: Vec3 }>;
  script: string;
  maxLength: number;
  onType: (text: string) => void;
};

const scene = ({ flight, typing, spot, landing, script, maxLength, onType }: KeysProps): SceneSetup => (canvas, root, redraw) => {
  const made = createProgram(canvas, vertex, fragment);
  if (!made) return null;
  const { gl, set, dispose } = made;
  const followed = follow(flight, redraw);

  const mesh = capMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW);
  ([[0, 4, 0], [1, 2, 16], [2, 3, 24]] as const).forEach(([at, size, offset]) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 36, offset);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
  // The desk and the case go first, then the keys.
  const parts = new Float32Array((keys.length + 2) * FLOATS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, parts, gl.DYNAMIC_DRAW);
  const fields = [[3, 3, 0], [4, 3, 3], [5, 3, 6], [6, 3, 9], [7, 4, 12], [8, 4, 16], [9, 4, 20], [10, 2, 24]] as const;
  for (const [at] of fields) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribDivisor(at, 1);
  }
  const drawParts = (first: number, count: number) => {
    for (const [at, size, offset] of fields) gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, (first * FLOATS + offset) * 4);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, count);
  };

  let lettersFont = "";
  const drawLetters = (font: string) => {
    lettersFont = font;
    const cell = 128;
    const sheet = Object.assign(document.createElement("canvas"), { width: cell * 8, height: cell * 8 });
    const pen = sheet.getContext("2d")!;
    Object.assign(pen, { fillStyle: "white", textAlign: "center", textBaseline: "middle" });
    keys.forEach((k, i) => {
      pen.font = `500 ${k.legend.length > 1 ? 34 : 54}px ${font}`;
      pen.fillText(k.legend, ((i % 8) + 0.5) * cell, (Math.floor(i / 8) + 0.5) * cell);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };

  const press = keys.map(() => 0);
  const held = keys.map(() => 0);
  const ripples = Array.from({ length: 8 }, () => ({ x: 0, z: 0, age: 9 }));
  let ripple = 0;
  let clock = 0;
  let line = "";
  let typed = 0;
  let auto = true;
  let home: Turn = compose(spin([1, 0, 0], PITCH), spin([0, 1, 0], YAW));
  let lens = { far: 1, scale: 1, x: 0, y: 0 };
  const write = (next: string) => onType((line = next));

  const strike = (id: string) => {
    const at = keys.findIndex((k) => k.id === (sharing[id] ?? id));
    if (at < 0) return;
    held[at] = 0.11;
    ripples[(ripple = (ripple + 1) % ripples.length)] = { x: keys[at].x, z: keys[at].z, age: 0 };
  };
  const enter = (raw: string) => {
    const id = raw.toLowerCase();
    if (flight.current > 0 || (raw.length > 1 && !keys.some((k) => k.id === id))) return false;
    if (auto) write("");
    auto = false;
    strike(id);
    if (id === "backspace") write(line.slice(0, -1));
    else if (id === "escape" || id === "enter") write("");
    else if (raw.length === 1) write(line.length >= maxLength ? raw : line + raw);
    return true;
  };

  // Which key is under a click: follow the line of sight down to the tops of the caps.
  const tap = (event: MouseEvent) => {
    const box = root.getBoundingClientRect();
    const back = (v: Vec3) => home.map((axis) => axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2]) as Vec3;
    const from = back([0, 0, lens.far]);
    const along = back([(event.clientX - box.left - lens.x) / lens.scale, (lens.y - event.clientY + box.top) / lens.scale, -1]);
    const t = (0.6 - from[1]) / along[1];
    const x = from[0] + along[0] * t, z = from[2] + along[2] * t;
    const key = keys.find((k) => Math.abs(x - k.x) < k.w / 2 && Math.abs(z - k.z) < 0.5);
    if (key) enter(key.id);
  };
  let start = { x: 0, y: 0 };
  const down = (event: PointerEvent) => (start = { x: event.clientX, y: event.clientY });
  const click = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) tap(event);
  };
  root.addEventListener("pointerdown", down);
  root.addEventListener("click", click);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);

  return {
    draw(f) {
      const q = flight.current;
      if (f.still) followed.still();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (q >= 1) return;
      if (lettersFont !== f.font) drawLetters(f.font);

      if (typing.current) clock += f.dt;
      if (auto && typed < script.length && (f.still || q > 0)) {
        // Whoever pauses it or scrolls on gets the whole line at once.
        typed = script.length;
        write(script);
      } else if (auto && clock > 0.5 + typed * 0.085 && typed < script.length) {
        const char = script[typed++];
        strike(char.toLowerCase());
        write(line + char);
      }

      const { surface, foreground, accent, background } = f.colors;
      const dark = isDark(f);
      const keyTone = dark ? mix(surface, foreground, 0.13) : mix(surface, { css: "", rgb: [1, 1, 1] }, 0.6);
      const modTone = dark ? mix(surface, foreground, 0.05) : mix(keyTone, foreground, 0.16);
      const tones = [keyTone.rgb, modTone.rgb, accent.rgb];
      const shell = dark ? mix(background, foreground, 0.1).rgb : mix(foreground, surface, 0.12).rgb;

      const { yaw: fy, pitch: fp, pointer } = f;
      const over = f.still ? 0 : pointer.over * (1 - clamp(q * 8));
      const yaw = fy + (pointer.x / f.width - 0.5) * 0.22 * over;
      const pitch = PITCH + fp + (pointer.y / f.height - 0.5) * 0.12 * over;
      home = compose(spin([1, 0, 0], pitch), spin([0, 1, 0], yaw));
      lens = keyboardLens(spotIn(root, spot.current));
      const { far, scale } = lens;
      /** A pixel on the stage, at some height towards the viewer. */
      const point = (x: number, y: number, z: number): Vec3 => [((x - lens.x) * (far - z)) / scale, ((lens.y - y) * (far - z)) / scale, z];

      const put = (i: number, at: Vec3, turn: Turn, size: number[], color: number[], look: number[], rest: number[]) =>
        parts.set([...at, ...turn[0], ...turn[1], ...turn[2], ...size, ...color, ...look, ...rest], i * FLOATS);

      put(0, apply(home, [0, -1.02, 0]), home, [13, 8, 1, 1], [0, 0, 0, clamp(1 - q * 12)], [2, 0, -1, 0], [0, 0]);

      // The case turns to face the viewer, grows past the edges of the stage and is the page.
      const rise = ease(clamp((q - 0.1) / (PAGE - 0.12))), back = -far * 0.12;
      const full = (far - back) / scale;
      const flat = clamp((rise - 0.55) / 0.4);
      put(
        1,
        blend([0, 0, 0], point(f.width / 2, f.height / 2, back), rise),
        compose(spin([1, 0, 0], lerp(pitch, Math.PI / 2, rise)), spin([0, 1, 0], yaw * (1 - rise))),
        [lerp(6.35, (f.width / 2) * full * 1.04, rise ** 1.6), lerp(2.36, (f.height / 2) * full * 1.04, rise ** 1.6), lerp(0.98, 0.1, rise), 1],
        [...blend(shell, landing.current.page, flat), q > PAGE ? 0 : 1],
        [1, 0, -1, flat],
        [0, 0],
      );

      keys.forEach((k, i) => {
        held[i] = Math.max(0, held[i] - f.dt);
        const goal = held[i] > 0 && q === 0 ? 1 : 0;
        press[i] += (goal - press[i]) * (f.dt ? 1 - Math.exp(-f.dt * (goal ? 48 : 16)) : 1);
        const { up, down: d, gone, cloud, lean, drift } = flightOf(i, q);
        const to = landing.current.keys[i];
        const time = f.time * 0.5 + drift;

        // Out of the keyboard along its own up, then loose in front of the page.
        const seat = apply(home, [k.x, 0.35 - press[i] * 0.3 + Math.sin(up * Math.PI) * 2.5, k.z]);
        const loose = point(
          f.width * (lerp(0.04 + k.w * 0.03, 0.96 - k.w * 0.03, cloud[0]) + Math.sin(time) * 0.015),
          f.height * (0.1 + cloud[1] * 0.84 + Math.cos(time * 0.8) * 0.015 - (q - 0.4) * 0.12),
          far * (0.04 + cloud[2] * 0.42),
        );
        let at = blend(seat, loose, up);
        let half = [k.w / 2 - 0.045, 0.455], height = 1, corner = 1, flatness = 0;
        let color = tones[k.tone];
        if (to) {
          const px = far / scale;
          const grow = d ** 2;
          at = blend(at, point(to.x, to.y, 0), d);
          at[2] += Math.sin(d * Math.PI) * far * 0.06;
          half = [lerp(half[0], (to.width / 2) * px, grow), lerp(half[1], (to.height / 2) * px, grow)];
          height = lerp(1, 0.02, grow);
          corner = lerp(1, (to.radius * px) / 0.12, grow);
          flatness = clamp((d - 0.72) / 0.24);
          color = blend(color, to.color, clamp((d - 0.45) / 0.45));
        }
        // It tumbles once on the way up and once more on the way down, and ends facing the viewer.
        const free = up * (1 - d);
        const swing = 0.9 * free;
        const turn = compose(
          spin([0, 0, 1], (lean[2] + Math.sin(time * 0.7) * 0.12) * swing),
          compose(
            spin([1, 0, 0], lerp(pitch, Math.PI / 2 - 0.25 * (1 - d), up) + lean[0] * swing + d * Math.PI * 2),
            spin([0, 1, 0], yaw * (1 - up) + (lean[1] + Math.cos(time * 0.6) * 0.14) * swing),
          ),
        );
        put(i + 2, at, turn, [...half, height, corner], [...color, to ? 1 - gone : 1 - d], [0, press[i], k.legend ? i : -1, flatness], [k.x, k.z]);
      });
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, parts);

      ripples.forEach((r, i) => {
        r.age += f.dt;
        set(`uRipple[${i}]`, [r.x, r.z, r.age, Math.max(0, 1 - r.age / 1.1) * clamp(1 - q * 10)]);
      });
      set("uInk", foreground.rgb);
      set("uInk2", light(accent.rgb) > 0.18 ? [0.06, 0.06, 0.07] : [1, 1, 1]);
      set("uGlow", accent.rgb);
      set("uShade", dark ? [0, 0, 0] : foreground.rgb.map((v) => v * 0.35));
      set("uDark", dark ? 1 : 0);
      // The light keeps its place in the room while the keys turn under it.
      const room = compose(spin([1, 0, 0], PITCH), spin([0, 1, 0], YAW));
      const unit = (v: Vec3) => v.map((x) => x / Math.hypot(...v)) as Vec3;
      set("uSun", apply(room, unit([-0.45, 0.85, 0.35])));
      set("uFill", apply(room, unit([0.8, 0.35, 0.5])));
      set("uEye", [0, 0, 1]);
      set("uView", [f.width, f.height]);
      set("uLens", [far, scale, lens.x, lens.y]);
      // The desk's shadow hides nothing, and the keys always pass in front of the page, however they turn.
      gl.depthMask(false);
      drawParts(0, 1);
      gl.depthMask(true);
      drawParts(1, 1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawParts(2, keys.length);
    },
    // Tab presses its key and still moves on, so nobody gets stuck here.
    key: (key) => enter(key) && key !== "Tab",
    dispose() {
      followed.stop();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("click", click);
      dispose();
    },
  };
};

export function KeysScene({ className, flight, typing, spot, landing, script, maxLength, onType }: KeysProps & { className?: string }) {
  const setup = React.useMemo(() => scene({ flight, typing, spot, landing, script, maxLength, onType }), [flight, typing, spot, landing, script, maxLength, onType]);
  return <Scene label="Keyboard. Type to press its keys, or tap them." setup={setup} drag yaw={YAW} maxPitch={0.42} className={className} />;
}
