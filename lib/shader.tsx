"use client";

/**
 * Shader backgrounds: full-bleed WebGL 2 surfaces with content on top, built on lib/scene.tsx.
 *
 * A background is a fragment shader that ends in `paint(vec3)`. This file gives it the size, time,
 * cursor, last click and theme colours, plus noise and colour helpers in GLSL. `paint` also keeps
 * text readable: it finds where the content sits and, only there, softens the picture until the
 * theme's text colour has WCAG AA contrast against every pixel.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, fullScreenVertex, type SceneFrame, type SceneProps, type SceneSetup } from "@/lib/scene";

type Uniforms = Record<string, number | readonly number[]>;

/** What every shader here can use. Distances are CSS pixels, measured from the bottom left. */
export const shaderInputs = `
uniform vec2 uSize, uPointer, uPressAt;
uniform float uDpr, uTime, uOver, uPress, uDark, uLimit;
uniform vec3 uBackground, uForeground, uAccent;
uniform vec4 uText;
out vec4 color;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
/** Smooth noise, 0 to 1. */
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < 4; i++) { sum += noise(p) * size; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; size *= 0.5; }
  return sum / 0.9375;
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
/** Turns a colour around the wheel, keeping its brightness. */
vec3 hue(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  return clamp(c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a)), 0.0, 1.0);
}
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
/** 1 over the content, fading to 0 around it. Use it to thin out detail behind text. */
float calm(vec2 at) {
  if (uText.z <= uText.x) return 0.0;
  vec2 out_ = max(max(uText.xy - at, at - uText.zw), 0.0);
  return 1.0 - smoothstep(4.0, 150.0, length(out_));
}
/** Leaves small values alone and levels off at most. */
float level(float v, float most) { float k = v / most; k *= k; return v / sqrt(sqrt(1.0 + k * k)); }
/** Writes the pixel. Behind text its brightness is held where the text stays readable. */
void paint(vec3 c) {
  vec3 l = toLinear(clamp(c, 0.0, 1.0));
  const vec3 weigh = vec3(0.2126, 0.7152, 0.0722);
  float bright = dot(l, weigh);
  vec3 held;
  if (uDark > 0.5) {
    // Dimmed white turns grey, so give it some of the accent's warmth instead.
    float goal = level(bright, uLimit);
    vec3 tint = toLinear(uAccent);
    held = mix(l * goal / max(bright, 1e-4), tint * goal / max(dot(tint, weigh), 1e-3), 0.55 * (1.0 - goal / max(bright, 1e-4)));
  } else {
    // Lighten towards a pale tint of the same colour, which stays cleaner than mixing in white.
    float goal = 1.0 - level(1.0 - bright, 1.0 - uLimit);
    vec3 pale = mix(vec3(1.0), l / max(max(l.r, max(l.g, l.b)), 1e-3), 0.55);
    held = mix(l, pale, clamp((goal - bright) / max(dot(pale, weigh) - bright, 1e-3), 0.0, 1.0));
  }
  vec2 at = gl_FragCoord.xy / uDpr;
  // A touch of grain hides banding in the slow gradients.
  color = vec4(toScreen(mix(l, held, calm(at))) + (hash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
}
`;

const luminance = (rgb: readonly number[]) => {
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Collects the values `shaderInputs` needs, once per frame. */
export function createInputs(root: HTMLElement) {
  const events = new AbortController();
  const down = { x: 0, y: 0 };
  let pressed = false;
  let pressedAt = -100;
  let at = [0, 0];
  root.addEventListener(
    "pointerdown",
    (e) => {
      const box = root.getBoundingClientRect();
      Object.assign(down, { x: e.clientX - box.left, y: e.clientY - box.top });
    },
    { signal: events.signal },
  );
  return {
    press: () => void (pressed = true),
    dispose: () => events.abort(),
    read(f: SceneFrame): Uniforms {
      if (pressed) [pressedAt, at] = [f.still ? -100 : f.time, [down.x, f.height - down.y]];
      pressed = false;
      const { background, foreground, accent } = f.colors;
      const dark = luminance(foreground.rgb) > luminance(background.rgb);
      const ink = luminance(foreground.rgb) + 0.05;
      let text = [0, 0, 0, 0];
      const content = root.querySelector("[data-shader-text]");
      if (content) {
        const a = root.getBoundingClientRect();
        const b = content.getBoundingClientRect();
        // Previews can be scaled down, so measure in the root's own pixels.
        const k = f.width / (a.width || 1);
        text = [(b.left - a.left) * k, f.height - (b.bottom - a.top) * k, (b.right - a.left) * k, f.height - (b.top - a.top) * k];
      }
      return {
        uSize: [f.width, f.height],
        uDpr: f.dpr,
        uTime: f.time,
        uPointer: [f.pointer.x, f.height - f.pointer.y],
        uOver: f.still ? 0 : f.pointer.over,
        uPress: Math.min(100, f.time - pressedAt),
        uPressAt: at,
        uDark: dark ? 1 : 0,
        // The brightest (dark themes) or darkest (light themes) pixel that keeps text at 4.8:1.
        uLimit: dark ? Math.max(0.01, ink / 4.8 - 0.05) : Math.min(0.95, ink * 4.8 - 0.05),
        uBackground: background.rgb,
        uForeground: foreground.rgb,
        uAccent: accent.rgb,
        uText: text,
      };
    },
  };
}

/** One program in a shader that takes several passes. Null where WebGL 2 isn't available. */
export function createPass(canvas: HTMLCanvasElement, fragment: string, vertex = fullScreenVertex) {
  const p = createProgram(canvas, vertex, fragment);
  if (!p) return null;
  const { gl, program, set } = p;
  const samplers = new Map<string, WebGLUniformLocation | null>();
  return {
    gl,
    program,
    /** Selects the program and what it draws into: a target, or the canvas when null. */
    use(into: Target | null, values: Uniforms = {}, textures: Record<string, WebGLTexture> = {}) {
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, into?.frame ?? null);
      gl.viewport(0, 0, into?.width ?? canvas.width, into?.height ?? canvas.height);
      for (const name in values) set(name, values[name]);
      Object.entries(textures).forEach(([name, texture], unit) => {
        if (!samplers.has(name)) samplers.set(name, gl.getUniformLocation(program, name));
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(samplers.get(name)!, unit);
      });
    },
    /** Fills the target from the fragment shader. */
    fill: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
    dispose: p.dispose,
  };
}

export type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number };

/** A half-float texture to draw into, for simulations and low-resolution passes. */
export function createTarget(gl: WebGL2RenderingContext, width: number, height: number, filter: "linear" | "nearest" = "linear"): Target {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  const mode = filter === "linear" ? gl.LINEAR : gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mode);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mode);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { texture, frame, width, height };
}

export function freeTarget(gl: WebGL2RenderingContext, t: Target) {
  gl.deleteFramebuffer(t.frame);
  gl.deleteTexture(t.texture);
}

/** Whether half-float targets work here. Ask before using createTarget. */
export const canDrawFloat = (gl: WebGL2RenderingContext) =>
  !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));

/** A background drawn by one fragment shader. `values` adds its own uniforms. */
export function shader(fragment: string, values?: (f: SceneFrame) => Uniforms): SceneSetup {
  return (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment);
    if (!pass) return null;
    const inputs = createInputs(root);
    return {
      press: inputs.press,
      draw(f) {
        pass.use(null, { ...inputs.read(f), ...values?.(f) });
        pass.fill();
      },
      dispose() {
        inputs.dispose();
        pass.dispose();
      },
    };
  };
}

export type ShaderSceneProps = Omit<SceneProps, "fallback">;

/** The section around a shader. Set text inside it in `text-foreground`. */
export function ShaderScene({ children, className, ...props }: ShaderSceneProps) {
  return (
    <Scene
      {...props}
      fallback={<div className="size-full bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--accent)_28%,transparent),transparent_70%)]" />}
      className={cn("@container grid min-h-[30rem] w-full place-items-center bg-background", className)}
    >
      {children && (
        <div data-shader-text className="relative m-6 text-foreground">
          {children}
        </div>
      )}
    </Scene>
  );
}
