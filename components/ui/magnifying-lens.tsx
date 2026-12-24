"use client";
/**
 * MagnifyingLens: a thick glass lens over live content. It magnifies, bends and splits light at the edge as you move it.
 *
 * Use when: the detail is the pitch, like fine print, a dense map, a data table or product craftsmanship.
 *
 * Usage:
 * ```tsx
 * <MagnifyingLens zoom={2}>
 *   <img src="/city-plan.png" alt="City plan" />
 * </MagnifyingLens>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, useFrame, useReducedMotion } from "@/lib/motion";

export type MagnifyingLensProps = {
  /** What to look at. It is rendered a second time inside the lens, so avoid ids and form fields. */
  children: React.ReactNode;
  /** Lens diameter in px. */
  size?: number;
  zoom?: number;
  /** How strongly the rim bends what is behind it, from 0 to 1. */
  bend?: number;
  /** How much the rim splits light into colours, from 0 to 1. */
  dispersion?: number;
  /** Where the lens starts, from 0 to 1 across the content. */
  start?: { x: number; y: number };
  /** Name for screen readers. */
  label?: string;
  className?: string;
};

/** Content kept around the visible circle, so the rim has something to bend inwards. */
const PAD = 40;

/** Red and green say how far to shift each pixel: nothing in the middle, more and more towards the rim. */
function drawMap(size: number) {
  const box = size + PAD * 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = box;
  const pen = canvas.getContext("2d")!;
  const image = pen.createImageData(box, box);
  for (let y = 0; y < box; y++)
    for (let x = 0; x < box; x++) {
      const dx = (x + 0.5 - box / 2) / (size / 2), dy = (y + 0.5 - box / 2) / (size / 2);
      const out = Math.hypot(dx, dy) || 1;
      const push = Math.min(1, out) ** 7 * 0.5;
      const i = (y * box + x) * 4;
      image.data[i] = 128 + (dx / out) * push * 255;
      image.data[i + 1] = 128 + (dy / out) * push * 255;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  pen.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

export function MagnifyingLens({
  children,
  size = 240,
  zoom = 1.8,
  bend = 0.6,
  dispersion = 0.5,
  start = { x: 0.5, y: 0.5 },
  label = "Magnifying lens",
  className,
}: MagnifyingLensProps) {
  const id = `sd-lens-${React.useId().replace(/[^\w-]/g, "")}`;
  const root = React.useRef<HTMLDivElement>(null);
  const lens = React.useRef<HTMLDivElement>(null);
  const copy = React.useRef<HTMLDivElement>(null);
  // Shares of the content's size, so the lens stays over the same spot when it resizes.
  const goal = React.useRef(start);
  const now = React.useRef({ ...start, vx: 0, vy: 0 });
  const drag = React.useRef<{ id: number; dx: number; dy: number } | null>(null);
  const [map, setMap] = React.useState("");
  const reduced = useReducedMotion();
  const box = size + PAD * 2;

  const place = React.useCallback(() => {
    const el = root.current;
    if (!el || !lens.current || !copy.current) return;
    const { x, y, vx, vy } = now.current;
    const w = el.clientWidth, h = el.clientHeight;
    const px = x * w, py = y * h;
    // It leans into the move and stretches a little, like something with weight.
    const speed = Math.min(1, Math.hypot(vx, vy) / 2400);
    const heading = Math.atan2(vy, vx);
    lens.current.style.transform =
      `translate(${(px - size / 2).toFixed(1)}px, ${(py - size / 2).toFixed(1)}px) perspective(700px)` +
      ` rotateX(${(clamp(-vy / 90, -16, 16)).toFixed(2)}deg) rotateY(${clamp(vx / 90, -16, 16).toFixed(2)}deg)` +
      ` rotate(${heading.toFixed(3)}rad) scale(${(1 + speed * 0.09).toFixed(3)}, ${(1 - speed * 0.07).toFixed(3)}) rotate(${(-heading).toFixed(3)}rad)`;
    copy.current.style.width = `${w}px`;
    copy.current.style.height = `${h}px`;
    copy.current.style.transform = `translate(${(box / 2 - px * zoom).toFixed(1)}px, ${(box / 2 - py * zoom).toFixed(1)}px) scale(${zoom})`;
  }, [size, zoom, box]);

  const go = (x: number, y: number) => {
    goal.current = { x: clamp(x), y: clamp(y) };
    if (reduced) {
      Object.assign(now.current, goal.current);
      place();
    }
  };

  useFrame(root, (dt) => {
    const at = now.current;
    const { x, y } = goal.current;
    if (x === at.x && y === at.y && !at.vx && !at.vy) return;
    const w = root.current!.clientWidth, h = root.current!.clientHeight;
    const from = { x: at.x, y: at.y };
    at.x = damp(at.x, x, 11, dt);
    at.y = damp(at.y, y, 11, dt);
    at.vx = damp(at.vx, ((at.x - from.x) * w) / dt, 14, dt);
    at.vy = damp(at.vy, ((at.y - from.y) * h) / dt, 14, dt);
    if (Math.abs(at.vx) + Math.abs(at.vy) < 1 && Math.abs(x - at.x) + Math.abs(y - at.y) < 0.0005) Object.assign(at, { x, y, vx: 0, vy: 0 });
    place();
  });

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the map needs a canvas, so it can only be drawn in the browser
    setMap(drawMap(size));
    const resize = new ResizeObserver(place);
    resize.observe(root.current!);
    return () => resize.disconnect();
  }, [size, place]);

  const point = (event: React.PointerEvent, dx = 0, dy = 0) => {
    const at = root.current!.getBoundingClientRect();
    go((event.clientX - at.left - dx) / at.width, (event.clientY - at.top - dy) / at.height);
  };
  const channel = (scale: number, name: string, values: string) => (
    <>
      <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" />
      <feColorMatrix values={values} result={name} />
    </>
  );
  const strength = size * 0.62 * bend;

  return (
    <div ref={root} onPointerMove={(event) => event.pointerType === "mouse" && !drag.current && point(event)} className={cn("@container relative isolate overflow-hidden", className)}>
      {children}
      <svg aria-hidden className="absolute size-0">
        <filter id={id} x="0" y="0" width={box} height={box} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          {map && <feImage href={map} x="0" y="0" width={box} height={box} preserveAspectRatio="none" result="map" />}
          {channel(strength * (1 - dispersion * 0.16), "red", "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0")}
          {channel(strength, "green", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0")}
          {channel(strength * (1 + dispersion * 0.16), "blue", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0")}
          <feBlend in="red" in2="green" mode="screen" result="both" />
          <feBlend in="both" in2="blue" mode="screen" />
        </filter>
      </svg>
      <div
        ref={lens}
        role="group"
        tabIndex={0}
        aria-label={`${label}. Move it with the arrow keys.`}
        onKeyDown={(event) => {
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
          if (!by) return;
          event.preventDefault();
          const { clientWidth: w, clientHeight: h } = root.current!;
          go(goal.current.x + (by[0] * 40) / w, goal.current.y + (by[1] * 40) / h);
        }}
        onPointerDown={(event) => {
          const at = event.currentTarget.getBoundingClientRect();
          drag.current = { id: event.pointerId, dx: event.clientX - at.left - at.width / 2, dy: event.clientY - at.top - at.height / 2 };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (drag.current?.id === event.pointerId) point(event, drag.current.dx, drag.current.dy);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        style={{ width: size, height: size }}
        className="absolute top-0 left-0 z-10 cursor-grab touch-none rounded-full shadow-[0_30px_60px_-12px_rgb(0_0_0/0.45),0_10px_20px_-8px_rgb(0_0_0/0.35)] will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent active:cursor-grabbing"
      >
        <div className="absolute inset-0 overflow-hidden rounded-full bg-background">
          <div className="absolute" style={{ inset: -PAD, filter: map ? `url(#${id})` : undefined }}>
            <div ref={copy} aria-hidden inert className="absolute top-0 left-0 origin-top-left bg-background">
              {children}
            </div>
          </div>
        </div>
        {/* Light on the glass: a bright rim, a window reflection up top and a glow where light leaves below. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(60% 34% at 34% 12%, rgb(255 255 255 / 0.55), transparent 70%), radial-gradient(70% 40% at 68% 100%, rgb(255 255 255 / 0.32), transparent 70%), radial-gradient(closest-side, transparent 82%, rgb(0 0 0 / 0.16) 97%, rgb(255 255 255 / 0.35))",
            boxShadow: "inset 0 0 0 1.5px rgb(255 255 255 / 0.65), inset 0 0 0 3px rgb(0 0 0 / 0.12), inset 0 -10px 24px rgb(0 0 0 / 0.12)",
          }}
        />
      </div>
    </div>
  );
}
