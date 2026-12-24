"use client";
/**
 * RibbonText: a satin ribbon printed with your message loops through space in 3D, with a second message
 * on its back. Drag to turn it; the cursor pushes waves along it.
 *
 * Use when: a page needs a moving band between sections, or a hero wants its slogan to run off both edges.
 *
 * Usage:
 * ```tsx
 * <RibbonText text="Ship it Friday" back="Rest on Saturday" />
 * ```
 */
import * as React from "react";
import { LetteringScene, type LetteringSceneProps } from "@/lib/lettering";
import type { SceneColor, SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { cn } from "@/lib/utils";

export type RibbonTextProps = {
  /** Printed on the front, over and over. */
  text: string;
  /** Printed on the back. The same text by default. */
  back?: string;
  /** Speed of the ribbon in px per second. Negative runs the other way, 0 holds it still. */
  speed?: number;
  /** Loops it makes on the way across, 0 to 3. */
  loops?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

const STEPS = 420;

const vertex = `
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aAlong;
layout(location = 3) in vec2 aPrint;
uniform vec2 uSize; uniform float uDeep, uShade;
out vec3 vNormal, vAlong, vAt; out vec2 vPrint;
void main() {
  vNormal = aNormal; vAlong = aAlong; vPrint = aPrint; vAt = aAt;
  vec3 p = aAt;
  const float eye = 1400.0;
  float w = 1.0 - p.z / eye;
  gl_Position = vec4(p.xy / uSize * 2.0, (-p.z / uDeep) * w * 0.5, w);
  if (uShade > 0.5) gl_Position = vec4((p.xy + vec2(p.z * 0.05 + 10.0, -34.0 + p.z * 0.06)) / uSize * 2.0 * (1.0 - 0.02), 0.0, 1.0);
}`;

const fragment = `
in vec3 vNormal, vAlong, vAt; in vec2 vPrint;
uniform sampler2D uFront, uBack; uniform vec3 uCloth, uOther; uniform float uDeep, uShade; uniform vec2 uRepeat;
void main() {
  float v = vPrint.y;
  if (uShade > 0.5) {
    float soft = 1.0 - smoothstep(0.2, 1.0, abs(v * 2.0 - 1.0));
    color = vec4(0.0, 0.0, 0.0, soft * (uDark > 0.5 ? 0.3 : 0.11));
    return;
  }
  vec3 n = normalize(vNormal), view = normalize(vec3(0.0, 0.0, 1400.0) - vAt);
  bool front = dot(n, view) > 0.0;
  if (!front) n = -n;
  // The back is printed the other way round, so it reads properly from behind.
  vec2 uv = front ? vec2(vPrint.x / uRepeat.x, 1.0 - v) : vec2(-vPrint.x / uRepeat.y, 1.0 - v);
  vec4 print = front ? texture(uFront, uv) : texture(uBack, uv);
  vec3 cloth = front ? uCloth : uOther;
  // Satin: threads run along the ribbon, so the shine stretches across it.
  vec3 along = normalize(vAlong), sun = normalize(vec3(-0.35, 0.75, 0.8)), halfway = normalize(sun + view);
  float t = dot(along, halfway), satin = pow(sqrt(max(0.0, 1.0 - t * t)), 26.0) * pow(max(dot(n, halfway), 0.0), 3.0);
  float light = 0.58 + 0.46 * max(dot(n, sun), 0.0) + 0.06 * n.x;
  // Further away sits in the shade of what is in front.
  light *= mix(0.72, 1.04, smoothstep(-0.8, 0.5, vAt.z / uDeep));
  vec3 c = mix(cloth, print.rgb / max(print.a, 1e-3), print.a) * light;
  c += satin * mix(cloth, vec3(1.0), 0.6) * 0.2;
  // A woven edge.
  float rim = min(v, 1.0 - v);
  c *= 1.0 - 0.16 * smoothstep(0.012, 0.004, abs(rim - 0.045));
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** Dark or light ink, whichever reads better on a colour. */
function inkOn({ rgb }: SceneColor, colors: { light: string; dark: string }) {
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? colors.dark : colors.light;
}

const ribbon =
  (text: string, back: string, speed: number, loops: number): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment, vertex);
    if (!pass) return null;
    const { gl } = pass;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sheet = document.createElement("canvas");
    const prints = [gl.createTexture(), gl.createTexture()];
    let ratio = [8, 8];
    let printed = "";
    const mesh = new Float32Array(STEPS * 2 * 11);
    const array = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    [3, 3, 3, 2].reduce((offset, size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 44, offset * 4);
      return offset + size;
    }, 0);
    const line = new Float32Array(STEPS * 3);
    let run = 0;

    const print = (cloths: SceneColor[], key: string) => {
      printed = key;
      const style = getComputedStyle(root.querySelector("[data-lettering]") ?? root);
      const tall = 160;
      const ctx = sheet.getContext("2d", { willReadFrequently: true })!;
      ratio = [text, back].map((words, i) => {
        const font = `${Math.max(700, Number(style.fontWeight) || 700)} ${tall * 0.62}px ${style.fontFamily}`;
        ctx.font = font;
        const gap = tall * 0.95;
        const wide = Math.min(4096, Math.ceil(ctx.measureText(words).width + gap));
        Object.assign(sheet, { width: wide, height: tall });
        ctx.font = font;
        ctx.fillStyle = inkOn(cloths[i], { light: "white", dark: "black" });
        ctx.textBaseline = "alphabetic";
        ctx.fillText(words, 0, tall * 0.72, wide - gap);
        // A four-pointed star between repeats.
        ctx.beginPath();
        const x = wide - gap / 2, y = tall * 0.5, r = tall * 0.21;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          if (!k) ctx.moveTo(x + r, y);
          ctx.quadraticCurveTo(x, y, x + Math.cos(a + Math.PI / 2) * r, y + Math.sin(a + Math.PI / 2) * r);
        }
        ctx.fill();
        gl.bindTexture(gl.TEXTURE_2D, prints[i]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
        if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        return wide / tall;
      });
    };

    return {
      draw(f) {
        const { accent, foreground } = f.colors;
        const cloths = [accent, foreground];
        const family = getComputedStyle(root.querySelector("[data-lettering]") ?? root).fontFamily;
        const key = [accent.css, foreground.css, family, document.fonts.check(`700 40px ${family}`)].join();
        if (key !== printed) print(cloths, key);

        run += speed * f.dt;
        const { width: W, height: H } = f;
        const wide = Math.max(34, Math.min(H * 0.24, W * 0.17));
        // Fewer loops fit across a phone.
        const turns = Math.min(loops, W < 520 ? 1 : 3);
        const across = W * 0.5 + wide * 2.5;
        const radius = Math.min(W * 0.2, H * 0.52) / Math.max(1, turns * 0.72);
        // Seen from above, so the back of each loop shows over the front.
        const lean = turns ? -0.62 : 0;
        const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), cx = Math.cos(f.pitch + lean), sx = Math.sin(f.pitch + lean);
        const px = f.pointer.x - W / 2, py = H / 2 - f.pointer.y, over = f.still ? 0 : f.pointer.over;
        const time = f.time;

        for (let i = 0; i < STEPS; i++) {
          const s = (i / (STEPS - 1)) * 2 - 1;
          // Loops gather in the middle and ease out towards the edges.
          const angle = Math.PI * turns * (s + 0.32 * Math.sin(Math.PI * s)) + (turns % 2 ? Math.PI : 0);
          const calm = Math.max(0, 1 - Math.abs(s) ** 5);
          let x = across * s * (turns ? 1.05 : 1) + Math.sin(angle) * radius * 1.35 * calm * (turns ? 1 : 0);
          let z = Math.cos(angle) * radius * calm * (turns ? 1 : 0) + Math.sin(s * 5 + time * 0.7) * wide * 0.35;
          let y = -s * H * 0.12 + Math.sin(s * 4.2 - time * 0.8) * H * 0.05 + Math.sin(s * 2 + time * 0.45) * H * 0.04;
          [x, z] = [x * cy + z * sy, z * cy - x * sy];
          [y, z] = [y * cx + z * sx, z * cx - y * sx];
          const near = Math.exp(-((x - px) ** 2 + (y - py) ** 2) / (wide * wide * 2.6)) * over;
          z += near * wide * 1.1;
          y += near * Math.sin(time * 5 + s * 22) * wide * 0.22;
          line[i * 3] = x;
          line[i * 3 + 1] = y;
          line[i * 3 + 2] = z;
        }
        let length = 0;
        for (let i = 0; i < STEPS; i++) {
          const a = Math.max(0, i - 1) * 3, b = Math.min(STEPS - 1, i + 1) * 3, o = i * 3;
          let tx = line[b] - line[a], ty = line[b + 1] - line[a + 1], tz = line[b + 2] - line[a + 2];
          const tl = Math.hypot(tx, ty, tz) || 1;
          tx /= tl; ty /= tl; tz /= tl;
          if (i) length += Math.hypot(line[o] - line[o - 3], line[o + 1] - line[o - 2], line[o + 2] - line[o - 1]);
          // Width: upright, square to the way it runs, then twisted a little.
          const s = i / STEPS;
          const twist = Math.sin(s * 9 + time * 0.9) * 0.34;
          const lift = Math.sin(f.pitch) * 0.4;
          let ux = -ty * tx, uy = 1 - ty * ty, uz = lift - ty * tz;
          const dot = ux * tx + uy * ty + uz * tz;
          ux -= dot * tx; uy -= dot * ty; uz -= dot * tz;
          const ul = Math.hypot(ux, uy, uz) || 1;
          ux /= ul; uy /= ul; uz /= ul;
          let nx = ty * uz - tz * uy, ny = tz * ux - tx * uz, nz = tx * uy - ty * ux;
          const c = Math.cos(twist), k = Math.sin(twist);
          [ux, nx] = [ux * c + nx * k, nx * c - ux * k];
          [uy, ny] = [uy * c + ny * k, ny * c - uy * k];
          [uz, nz] = [uz * c + nz * k, nz * c - uz * k];
          for (const side of [0, 1]) {
            const h = (side - 0.5) * wide;
            mesh.set([line[o] + ux * h, line[o + 1] + uy * h, line[o + 2] + uz * h, nx, ny, nz, tx, ty, tz, (length - run) / wide, side], (i * 2 + side) * 11);
          }
        }

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.bindVertexArray(array);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
        const [r, g, b] = f.colors.background.rgb;
        const shared = {
          uSize: [W, H], uDpr: f.dpr, uDark: r + g + b < 1.5 ? 1 : 0, uDeep: radius + wide * 2 + W * 0.3, uCloth: accent.rgb, uOther: foreground.rgb,
          uRepeat: ratio,
        };
        for (const shade of [1, 0]) {
          if (shade) {
            gl.enable(gl.BLEND);
            gl.disable(gl.DEPTH_TEST);
          } else {
            gl.disable(gl.BLEND);
            gl.enable(gl.DEPTH_TEST);
          }
          pass.use(null, { ...shared, uShade: shade }, { uFront: prints[0], uBack: prints[1] });
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, STEPS * 2);
        }
      },
      dispose: pass.dispose,
    };
  };

export function RibbonText({ text, back = text, speed = 70, loops = 2, as, className }: RibbonTextProps) {
  const setup = React.useMemo(() => ribbon(text, back, speed, loops), [text, back, speed, loops]);
  return (
    <LetteringScene
      text={back === text ? text : `${text}. ${back}`}
      as={as}
      setup={setup}
      drag
      maxPitch={0.5}
      className={cn("h-[clamp(20rem,45cqi,26rem)] rounded-none!", className)}
    />
  );
}
