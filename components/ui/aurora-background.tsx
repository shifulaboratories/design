"use client";
/**
 * AuroraBackground: slow curtains of light that drift behind your content. Colours come from the
 * theme's accent unless you pass your own, and the layers shift with the cursor for depth.
 * Set text over it in `text-foreground`: muted greys lose contrast on the brightest parts.
 *
 * Use when: a hero, sign-in page or closing section needs atmosphere without a photo or video.
 *
 * Usage:
 * ```tsx
 * <AuroraBackground className="min-h-[560px]">
 *   <Hero align="center" title="Close the books in a day" description="…" />
 * </AuroraBackground>
 * ```
 */
import * as React from "react";
import { Backdrop, type Rgb, type Scene } from "@/lib/backdrop";

export type AuroraBackgroundProps = {
  children?: React.ReactNode;
  /** Three CSS colours, front curtain to back. Defaults to the accent and two neighbours on the colour wheel. */
  colors?: [string, string, string];
  /** How strong the light is, from 0 to 1. It never goes past the point where `text-foreground` stops being readable. */
  intensity?: number;
  /** 1 is a slow drift, 2 is twice as fast. */
  speed?: number;
  /** Show a pause button in the bottom corner. Turn it off only if the page has its own. */
  pauseButton?: boolean;
  className?: string;
};

const ACCENTS: [string, string, string] = [
  "var(--accent)",
  "oklch(from var(--accent) max(l, 0.62) c calc(h - 48))",
  "oklch(from var(--accent) max(l, 0.6) c calc(h - 100))",
];

/** Relative luminance, as WCAG contrast uses it. */
const luminance = (color: number[]) => {
  const [r, g, b] = color.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The strongest light that still leaves the theme's text at 4.5:1 or better on the brightest spot. */
function readableLimit(tints: Rgb[], text: Rgb, ground: Rgb) {
  const ink = luminance(text);
  const passes = (power: number) =>
    tints.every((tint) => {
      const spot = luminance(tint.map((c, i) => ground[i] + (c - ground[i]) * power));
      return (Math.max(spot, ink) + 0.05) / (Math.min(spot, ink) + 0.05) >= 4.6;
    });
  let power = 1;
  while (power > 0.1 && !passes(power)) power -= 0.02;
  return power;
}

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `
precision highp float;
uniform vec2 size;uniform float time;uniform float power;uniform vec2 look;uniform vec3 tint[3];
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+19.)*.15;}
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  float x0=(uv.x-.5)*max(size.x/size.y,.9);
  vec3 light=vec3(0.);float cover=0.;
  for(int i=0;i<3;i++){
    float k=float(i);
    float depth=1.+k*.55;
    float x=x0*depth+look.x*(.16-k*.05)+k*3.7;
    float t=time*(.05-.008*k);
    // The curtain's hem: a slow fold with a finer one riding on it.
    float hem=.34+k*.13+(fbm(vec2(x*.9+t,t*.8+k*9.))-.5)*.62+look.y*(.05-k*.015);
    float up=uv.y-hem;
    // Rays: stretched noise, bent by the fold so they lean like cloth.
    float bend=fbm(vec2(x*1.4-t*1.6,k*5.+t))*1.6;
    float rays=.42+.58*noise(vec2((x+bend*.5)*9.,uv.y*.7+t*2.+k*11.));
    rays*=.6+.4*noise(vec2((x+bend*.35)*26.,t*3.+k*4.));
    float curtain=smoothstep(-.05,.05,up)*exp(-max(up,0.)*(2.6+k*.5))*rays;
    curtain+=exp(-abs(up)*5.)*.16;
    curtain*=(1.05-k*.2);
    vec3 c=mix(tint[i],(i==0?tint[1]:i==1?tint[2]:tint[0]),smoothstep(.02,.5,up)*.75);
    float a=clamp(curtain,0.,1.)*(1.-cover);
    light+=c*a;cover+=a;
  }
  float fade=smoothstep(0.,.22,uv.y)*smoothstep(1.02,.8,uv.y);
  float grain=(hash(gl_FragCoord.xy)-.5)/170.;
  float a=power*fade;
  gl_FragColor=vec4(max(light*a+grain*cover*a,0.),cover*a);
}`;

function createAurora(canvas: HTMLCanvasElement, params: React.RefObject<{ intensity: number; speed: number }>): Scene | null {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const [size, time, power, look, tint] = [u("size"), u("time"), u("power"), u("look"), u("tint")];

  const target = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  let elapsed = 40;
  let limit = 1;
  const onMove = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    target.x = ((e.clientX - box.left) / box.width) * 2 - 1;
    target.y = 1 - ((e.clientY - box.top) / box.height) * 2;
  };
  const host = canvas.parentElement;
  host?.addEventListener("pointermove", onMove);

  return {
    resize(width, height) {
      // The light is soft, so half resolution looks the same and costs a quarter.
      canvas.width = Math.max(1, Math.round(width / 2));
      canvas.height = Math.max(1, Math.round(height / 2));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
    },
    recolor([text, ground, ...tints]: Rgb[]) {
      limit = readableLimit(tints, text, ground);
      gl.uniform3fv(tint, new Float32Array(tints.flat().map((n) => n / 255)));
    },
    draw(delta) {
      elapsed += delta * params.current.speed;
      eye.x += (target.x - eye.x) * Math.min(1, delta * 2);
      eye.y += (target.y - eye.y) * Math.min(1, delta * 2);
      gl.uniform1f(time, elapsed);
      gl.uniform1f(power, Math.min(params.current.intensity, limit));
      gl.uniform2f(look, eye.x, eye.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      host?.removeEventListener("pointermove", onMove);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export function AuroraBackground({ children, colors = ACCENTS, intensity = 0.75, speed = 1, pauseButton = true, className }: AuroraBackgroundProps) {
  const params = React.useRef({ intensity, speed });
  React.useEffect(() => {
    params.current = { intensity, speed };
  }, [intensity, speed]);
  const setup = React.useCallback((el: HTMLCanvasElement) => createAurora(el, params), []);

  return (
    <Backdrop setup={setup} colors={["var(--foreground)", "var(--background)", ...colors]} pauseButton={pauseButton} className={className}>
      {children}
    </Backdrop>
  );
}
