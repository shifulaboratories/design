"use client";
/**
 * BulgeHover: a picture that swells into a glass lens under the cursor and drags behind it as it moves.
 *
 * Use when: pictures in a grid, article or case study should react to the cursor without a caption or overlay getting in the way.
 *
 * Usage:
 * ```tsx
 * <BulgeHover src="/work/harbour.jpg" alt="A harbour at dusk" className="aspect-4/5" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { usePointer, type PointerState } from "@/lib/motion";
import { createProgram, fullScreenVertex } from "@/lib/scene";
import { coverGlsl, imageTexture } from "@/lib/textures";

export type BulgeHoverProps = {
  src: string;
  alt: string;
  /** Size of the lens, as a share of the picture's shorter side. */
  radius?: number;
  /** How far it swells, 0 to 1. Below 0 it pinches in instead. */
  strength?: number;
  /** Where the lens waits when nobody is pointing, from 0 to 1 across and down. Leave out for a plain picture at rest. */
  rest?: { x: number; y: number };
  /** Makes the picture a link. */
  href?: string;
  className?: string;
};

const fragment = `
uniform sampler2D uPicture; uniform vec2 uView, uAt, uDrag; uniform float uShape, uRadius, uSwell;
out vec4 color;
${coverGlsl}
vec3 look(vec2 uv) { return texture(uPicture, cover(uv, uView.x / uView.y, uShape)).rgb; }
void main() {
  vec2 uv = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y) / uView, side = uView / min(uView.x, uView.y);
  vec2 d = (uv - uAt) * side / uRadius;
  float r = length(d), dome = r < 1.0 ? (1.0 - r * r) * (1.0 - r * r) : 0.0;
  vec2 drag = uDrag * dome;
  vec3 c;
  // Red, green and blue bend by slightly different amounts, like a thick lens.
  for (int i = 0; i < 3; i++) {
    float k = 1.0 - uSwell * dome * (0.62 + float(i - 1) * 0.045 * r);
    c[i] = look(uAt + (uv - uAt) * k - drag)[i];
  }
  if (r < 1.0) {
    vec3 n = normalize(vec3(d * 4.0 * (1.0 - r * r) * uSwell * 0.42, 1.0)), light = normalize(vec3(-0.5, -0.65, 0.75));
    c *= 1.0 + (dot(n, light) - light.z) * 0.6;
    c += pow(max(dot(reflect(-light, n), vec3(0.0, 0.0, 1.0)), 0.0), 40.0) * 0.6 * abs(uSwell) * smoothstep(1.0, 0.7, r);
  }
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** Draws the lens over a loaded picture. The canvas only exists while it is needed, so a page can hold any number of these. */
function createLens(host: HTMLElement, image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full";
  const p = createProgram(canvas, fullScreenVertex, fragment);
  if (!p) return null;
  try {
    imageTexture(p.gl, image);
  } catch {
    // The picture's own server doesn't let WebGL read it.
    p.dispose();
    return null;
  }
  host.appendChild(canvas);
  let last: PointerState | null = null;
  const drag = { x: 0, y: 0 };
  return {
    draw(at: PointerState, radius: number, strength: number) {
      const { gl, set } = p;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(host.clientWidth * dpr);
      const h = Math.round(host.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      const pull = (from: number, to: number) => Math.max(-0.09, Math.min(0.09, (to - from) * 2.2));
      drag.x += ((last ? pull(last.x, at.x) : 0) - drag.x) * 0.25;
      drag.y += ((last ? pull(last.y, at.y) : 0) - drag.y) * 0.25;
      last = at;
      gl.viewport(0, 0, w, h);
      set("uView", [w, h]);
      set("uShape", image.naturalWidth / image.naturalHeight);
      set("uAt", [at.x, at.y]);
      set("uDrag", [drag.x * at.active, drag.y * at.active]);
      set("uRadius", radius * (0.6 + 0.4 * at.active));
      set("uSwell", strength * at.active);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    remove() {
      canvas.remove();
      p.dispose();
    },
  };
}

export function BulgeHover({ src, alt, radius = 0.42, strength = 0.8, rest, href, className }: BulgeHoverProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const picture = React.useRef<HTMLImageElement>(null);
  const lens = React.useRef<ReturnType<typeof createLens>>(null);
  const [loaded, setLoaded] = React.useState(false);
  const restX = rest?.x;
  const restY = rest?.y;

  const draw = React.useCallback(
    (at: PointerState) => {
      const image = picture.current;
      if (!root.current || !image?.naturalWidth) return;
      const resting = restX !== undefined && restY !== undefined;
      if (at.active < 0.002 && !resting) {
        lens.current?.remove();
        lens.current = null;
        return;
      }
      lens.current ??= createLens(root.current, image);
      // With a resting place, the lens glides there instead of flattening out.
      const k = at.active;
      lens.current?.draw(resting ? { x: restX + (at.x - restX) * k, y: restY + (at.y - restY) * k, active: 1 } : at, radius, strength);
    },
    [radius, strength, restX, restY],
  );

  usePointer(root, draw, { speed: 9 });

  React.useEffect(() => {
    // Covers pictures that finished loading before React started.
    if (!loaded && !picture.current?.complete) return;
    const still = () => draw({ x: 0.5, y: 0.5, active: 0 });
    still();
    const sized = new ResizeObserver(still);
    if (restX !== undefined && root.current) sized.observe(root.current);
    return () => {
      sized.disconnect();
      lens.current?.remove();
      lens.current = null;
    };
  }, [draw, loaded, restX, src]);

  return (
    <div ref={root} className={cn("relative isolate aspect-square w-full overflow-hidden rounded-ui bg-surface-2", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={picture} src={src} alt={alt} crossOrigin="anonymous" draggable={false} onLoad={() => setLoaded(true)} className="absolute inset-0 size-full object-cover" />
      {href && (
        <a href={href} className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent">
          <span className="sr-only">Open {alt}</span>
        </a>
      )}
    </div>
  );
}
