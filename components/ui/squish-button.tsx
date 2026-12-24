"use client";
/**
 * SquishButton: a button made of soft silicone. It dents exactly where you press, swells around your
 * finger, stretches its own label into the dimple and wobbles back when you let go. Drag while
 * pressing to knead it.
 *
 * Use when: one main action should be impossible not to press, like sign up, play, or add to bag.
 *
 * Usage:
 * ```tsx
 * <SquishButton size="lg" onClick={join}>Join the waitlist</SquishButton>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { createProgram, fullScreenVertex } from "@/lib/scene";
import { useSpring } from "@/lib/spring";

/** Room around the button for its shadow and for bulging, in pixels. */
const PAD = 28;

const FRAGMENT = `
uniform vec2 uSize, uHalf, uAt;
uniform float uDpr, uRadius, uDent, uLift, uWave, uDark;
uniform vec3 uBase;
uniform vec4 uInk;
uniform sampler2D uLabel;
out vec4 color;

float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float finger() { return uHalf.y * 0.78; }
/** How far inside the outline a point is. The outline itself bulges when something presses near it. */
float inside(vec2 p) {
  float s = finger() * 2.0;
  vec2 d = p - uAt;
  float swell = uDent * uHalf.y * 0.13 * exp(-dot(d, d) / (2.0 * s * s));
  float ripple = uWave * uHalf.y * 0.05 * sin(length(d) * 0.12) * exp(-length(d) / (uHalf.y * 4.0));
  return -box(p, uHalf, uRadius) + swell + ripple;
}
/** Height of the surface: a rounded pad, minus the dimple, plus the ring it pushes up. */
float height(vec2 p) {
  float edge = uHalf.y * 0.82;
  float t = clamp(inside(p) / edge, 0.0, 1.0);
  float pad = uHalf.y * 0.62 * sqrt(max(1.0 - (1.0 - t) * (1.0 - t), 0.0));
  float s = finger();
  float r = length(p - uAt);
  float dimple = exp(-r * r / (2.0 * s * s * 0.42));
  float ring = exp(-pow((r - s * 1.55) / (s * 0.55), 2.0));
  float wave = uWave * sin(r * 0.16) * exp(-r / (uHalf.y * 3.5)) * uHalf.y * 0.1;
  return pad + smoothstep(0.0, 0.35, t) * (uHalf.y * (uDent * (ring * 0.13 - dimple * 0.52) + uLift * dimple * 0.1) + wave);
}
void main() {
  vec2 p = gl_FragCoord.xy / uDpr - uSize * 0.5;
  float body = inside(p);
  float cover = clamp(body * uDpr + 0.5, 0.0, 1.0);

  // The shadow carries some of the button's colour, the way light passes through silicone.
  float drop = -box(p + vec2(0.0, 7.0), uHalf - 5.0, max(uRadius - 5.0, 0.0));
  float shade = smoothstep(-17.0, 9.0, drop) * mix(0.42, 0.6, uDark);
  float tight = smoothstep(-4.0, 3.0, -box(p + vec2(0.0, 2.0), uHalf - 1.0, uRadius)) * 0.22;
  vec4 under = vec4(uBase * mix(0.42, 0.18, uDark), 1.0) * max(shade * smoothstep(-20.0, 0.0, drop), tight);

  float e = 0.75;
  vec2 slope = vec2(height(p + vec2(e, 0)) - height(p - vec2(e, 0)), height(p + vec2(0, e)) - height(p - vec2(0, e))) / (2.0 * e);
  vec3 n = normalize(vec3(-slope, 1.0));
  vec3 light = normalize(vec3(-0.35, 0.8, 0.75));

  // Written so a flat, untouched surface is exactly the theme colour, which keeps the label's contrast.
  float lit = (dot(n, light) - light.z);
  vec3 c = uBase * (1.0 + lit * 0.62);
  float bend = 1.0 - n.z;
  c += uBase * bend * 0.34;                                        // light glowing through the thin edge
  c += vec3(1.0) * pow(max(dot(n, normalize(light + vec3(0, 0, 1))), 0.0), 60.0) * smoothstep(0.02, 0.22, bend) * 0.42;
  // A window reflected along the top edge.
  float window = smoothstep(0.42, 0.62, n.y) * (1.0 - smoothstep(0.74, 0.9, n.y));
  c = mix(c, vec3(1.0), window * 0.5 * smoothstep(-uHalf.x, -uHalf.x * 0.7, p.x) * (1.0 - smoothstep(uHalf.x * 0.72, uHalf.x, p.x)));
  // Light from the table below.
  c += uBase * smoothstep(0.5, 0.95, -n.y) * 0.3;
  float r = length(p - uAt);
  c *= 1.0 - 0.3 * max(uDent, 0.0) * exp(-r * r / (finger() * finger() * 0.75));

  // The label is printed on the skin, so it is pulled in where the skin is.
  vec2 pull = (p - uAt) * uDent * 0.34 * exp(-r * r / (finger() * finger() * 1.7));
  vec2 q = p + pull + slope * uDent * 1.2;
  float ink = texture(uLabel, q / uSize + 0.5).a;
  c = mix(c, uInk.rgb * (1.0 + min(lit, 0.0) * 0.4), ink);

  vec4 top = vec4(clamp(c, 0.0, 1.0), 1.0) * cover;
  color = top + under * (1.0 - cover);
}`;

type Painter = NonNullable<ReturnType<typeof createProgram>> & { canvas: HTMLCanvasElement; texture: WebGLTexture };
let shared: Painter | null | undefined;

/** One WebGL canvas draws every SquishButton on the page, since browsers only allow a few. */
function painter() {
  if (shared && !shared.gl.isContextLost()) return shared;
  if (shared === null) return null;
  const canvas = document.createElement("canvas");
  const made = createProgram(canvas, fullScreenVertex, FRAGMENT);
  if (!made) return (shared = null);
  const { gl } = made;
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  return (shared = { ...made, canvas, texture });
}

let swatch: CanvasRenderingContext2D | null = null;
/** Any CSS colour as red, green and blue from 0 to 1. */
function toRgb(css: string) {
  swatch ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = css;
  swatch.fillRect(0, 0, 1, 1);
  return [...swatch.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
}

const tones = {
  accent: "bg-accent text-accent-foreground",
  primary: "bg-primary text-primary-foreground",
  surface: "bg-surface-2 text-foreground",
};

const sizes = {
  sm: "h-11 px-6 text-sm",
  md: "h-14 px-8 text-base",
  lg: "h-20 px-12 text-xl",
};

export interface SquishButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The label. Text only, because it is printed onto the surface and bends with it. */
  children: string;
  /** @default "accent" */
  tone?: keyof typeof tones;
  /** @default "md" */
  size?: keyof typeof sizes;
}

export function SquishButton({ children, tone = "accent", size = "md", className, type = "button", ...props }: SquishButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null);
  const face = React.useRef<HTMLSpanElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const look = React.useRef<{ base: number[]; ink: number[]; label: HTMLCanvasElement; width: number; height: number; radius: number; dpr: number } | null>(null);
  const held = React.useRef(false);

  const spring = useSpring(
    { dent: 0, x: 0, y: 0, lift: 0 },
    (now, speed) => {
      const l = look.current;
      const p = l && painter();
      const out = canvas.current;
      if (!l || !p || !out) return;
      const [w, h] = [l.width + PAD * 2, l.height + PAD * 2];
      const [pw, ph] = [Math.round(w * l.dpr), Math.round(h * l.dpr)];
      if (p.canvas.width !== pw || p.canvas.height !== ph) Object.assign(p.canvas, { width: pw, height: ph });
      const { gl, set } = p;
      gl.viewport(0, 0, pw, ph);
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l.label);
      set("uSize", [w, h]);
      // Pressing squeezes it a little wider and flatter; letting go overshoots the other way.
      set("uHalf", [l.width / 2 + now.dent * l.height * 0.02, (l.height / 2) * (1 - now.dent * 0.035)]);
      set("uAt", [now.x, now.y]);
      set("uDpr", l.dpr);
      set("uRadius", l.radius);
      set("uDent", clamp(now.dent, -0.5, 1.25));
      set("uLift", now.lift);
      set("uWave", held.current ? 0 : clamp(speed.dent / 30, -1, 1));
      set("uDark", l.base[0] * 0.3 + l.base[1] * 0.6 + l.base[2] * 0.1 < 0.35 ? 1 : 0);
      set("uBase", l.base);
      set("uInk", [...l.ink, 1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (out.width !== pw || out.height !== ph) Object.assign(out, { width: pw, height: ph });
      const ctx = out.getContext("2d")!;
      ctx.clearRect(0, 0, pw, ph);
      ctx.drawImage(p.canvas, 0, 0);
    },
    { stiffness: 420, damping: 9, perValue: { x: { stiffness: 900, damping: 52 }, y: { stiffness: 900, damping: 52 }, lift: { stiffness: 160, damping: 20 } } },
  );

  // Reads the size, colours and label from the plain button underneath, and again when any of them change.
  React.useEffect(() => {
    const el = button.current!;
    const plain = face.current!;
    const read = () => {
      if (!painter() || !el.offsetWidth) return;
      const css = getComputedStyle(plain);
      const [width, height] = [el.offsetWidth, el.offsetHeight];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const label = document.createElement("canvas");
      Object.assign(label, { width: Math.round((width + PAD * 2) * dpr), height: Math.round((height + PAD * 2) * dpr) });
      const ctx = label.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      ctx.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#000";
      const m = ctx.measureText("x");
      const text = css.textTransform === "uppercase" ? children.toUpperCase() : children;
      ctx.fillText(text, width / 2 + PAD, height / 2 + PAD + m.actualBoundingBoxAscent * 0.62);
      look.current = {
        base: toRgb(css.backgroundColor),
        ink: toRgb(css.color),
        label,
        width,
        height,
        dpr,
        // Soft things have no sharp corners, even in themes that do.
        radius: clamp(parseFloat(css.borderTopLeftRadius) || 0, height * 0.24, height / 2),
      };
      spring.jump({});
      canvas.current!.style.opacity = "1";
      plain.style.opacity = "0";
    };
    read();
    const sized = new ResizeObserver(read);
    sized.observe(el);
    const themed = new MutationObserver(read);
    for (const node of [document.documentElement, el.closest("[data-theme]")])
      if (node) themed.observe(node, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    let gone = false;
    document.fonts?.ready.then(() => !gone && read());
    return () => {
      gone = true;
      sized.disconnect();
      themed.disconnect();
    };
  }, [children, tone, size, spring]);

  const place = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    const [w, h] = [box.width / 2, box.height / 2];
    return { x: clamp(e.clientX - box.left - w, -w * 0.94, w * 0.94), y: clamp(h - (e.clientY - box.top), -h * 0.7, h * 0.7) };
  };
  const press = () => {
    held.current = true;
    spring.to({ dent: 1 });
  };
  const release = () => {
    if (!held.current) return;
    held.current = false;
    spring.to({ dent: 0 });
  };

  return (
    <button
      {...props}
      ref={button}
      type={type}
      onPointerEnter={(e) => {
        props.onPointerEnter?.(e);
        if (e.pointerType === "mouse" && !held.current) {
          spring.jump(place(e));
          spring.to({ lift: 1 });
        }
      }}
      onPointerDown={(e) => {
        props.onPointerDown?.(e);
        if (e.button !== 0) return;
        spring.jump(place(e));
        press();
      }}
      onPointerMove={(e) => {
        props.onPointerMove?.(e);
        spring.to(place(e));
      }}
      onPointerUp={(e) => {
        props.onPointerUp?.(e);
        release();
      }}
      onPointerCancel={(e) => {
        props.onPointerCancel?.(e);
        release();
      }}
      onPointerLeave={(e) => {
        props.onPointerLeave?.(e);
        release();
        spring.to({ lift: 0 });
      }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e);
        if ((e.key !== " " && e.key !== "Enter") || e.repeat) return;
        spring.jump({ x: 0, y: 0 });
        press();
      }}
      onKeyUp={(e) => {
        props.onKeyUp?.(e);
        release();
      }}
      onBlur={(e) => {
        props.onBlur?.(e);
        release();
      }}
      className={cn(
        "relative inline-flex max-w-full shrink-0 cursor-pointer touch-manipulation rounded-control font-semibold select-none [-webkit-tap-highlight-color:transparent]",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      {/* The real label. It is also the whole button where WebGL isn't available. */}
      <span ref={face} className={cn("flex size-full items-center justify-center rounded-[inherit] whitespace-nowrap", tones[tone], sizes[size])}>
        {children}
      </span>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute opacity-0" style={{ inset: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)` }} />
    </button>
  );
}
