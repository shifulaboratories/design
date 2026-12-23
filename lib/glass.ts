/**
 * Liquid glass: bends whatever is behind an element, the way the rounded edge of a thick piece of
 * glass does. No dependencies besides React.
 *
 * It works out how far light shifts at each point of the edge, stores that in a small image, and
 * points an SVG displacement filter at it through `backdrop-filter`. The browser does the rest, so
 * live content behind the glass (text, video, anything scrolling) keeps bending for free.
 *
 * Only Chromium browsers can bend a backdrop today. Safari and Firefox get frosted glass instead.
 */
import * as React from "react";

export type GlassOptions = {
  /** Width of the curved edge, in pixels. The middle is flat and doesn't bend. */
  edge?: number;
  /** Furthest the edge shifts what's behind it, in pixels. */
  bend?: number;
  /** Blur behind the glass, in pixels. */
  blur?: number;
  /** How far colours split at the edge, from 0 to 1. Above 0 costs three passes instead of one. */
  dispersion?: number;
};

/** The bright rim and the soft shade inside it. Put it on the glass element, or on a layer that fills it. */
export const glassRim =
  "shadow-[inset_0_0_0_1px_rgb(255_255_255/0.28),inset_1.5px_1.5px_1px_-0.5px_rgb(255_255_255/0.85),inset_-1.5px_-1.5px_1px_-0.5px_rgb(255_255_255/0.5),inset_0_0_14px_rgb(255_255_255/0.22),inset_0_-8px_18px_-10px_rgb(0_0_0/0.3)]";

/** Distance from a point to the outline of a rounded box centred on 0,0. Negative inside. */
function outline(x: number, y: number, halfW: number, halfH: number, radius: number) {
  const dx = Math.abs(x) - halfW + radius;
  const dy = Math.abs(y) - halfH + radius;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

/**
 * How much a ray shifts at `t` across the edge, where 0 is the outer rim and 1 is where it goes
 * flat. The profile is a squircle, and the ray bends by Snell's law with glass at 1.5.
 */
function shift(t: number) {
  const height = (at: number) => (1 - (1 - at) ** 4) ** 0.25;
  const at = Math.max(t, 0.015);
  const slope = Math.atan((height(Math.min(1, at + 0.005)) - height(at - 0.005)) / 0.01);
  return Math.tan(slope - Math.asin(Math.sin(slope) / 1.5)) * (0.4 + height(at));
}
const strongest = shift(0);

/** Red holds the sideways shift and green the up-down one. Mid-grey means no shift. */
function drawMap(width: number, height: number, radius: number, edge: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  const [halfW, halfH] = [width / 2, height / 2];
  const from = (x: number, y: number) => outline(x, y, halfW, halfH, radius);
  for (let py = 0; py < height; py++)
    for (let px = 0; px < width; px++) {
      const [x, y] = [px + 0.5 - halfW, py + 0.5 - halfH];
      const t = -from(x, y) / edge;
      let [dx, dy] = [0, 0];
      if (t < 1) {
        // The steepest way out of the shape. Light comes from the other side, further in.
        const [nx, ny] = [from(x + 0.5, y) - from(x - 0.5, y), from(x, y + 0.5) - from(x, y - 0.5)];
        const length = Math.hypot(nx, ny) || 1;
        const amount = shift(Math.max(t, 0)) / strongest;
        dx = (-nx / length) * amount;
        dy = (-ny / length) * amount;
      }
      const i = (py * width + px) * 4;
      image.data[i] = 127.5 + dx * 127.5;
      image.data[i + 1] = 127.5 + dy * 127.5;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

const SVG = "http://www.w3.org/2000/svg";
const node = (name: string, attributes: Record<string, string | number>, children: Element[] = []) => {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  el.append(...children);
  return el;
};

/** Other browsers accept url() in backdrop-filter and then draw nothing, so CSS.supports can't tell. */
const canBend = () => "userAgentData" in navigator;

/** Turns the element into glass. It follows the element's size and corner radius. */
export function useGlass(
  ref: React.RefObject<HTMLElement | null>,
  { edge = 24, bend = 40, blur = 1, dispersion = 0.25 }: GlassOptions = {},
) {
  const id = `glass${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!canBend()) {
      el.style.backdropFilter = `blur(${Math.max(blur, 8)}px) saturate(1.6)`;
      return () => {
        el.style.backdropFilter = "";
      };
    }

    const filter = node("filter", { id, "color-interpolation-filters": "sRGB", filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", x: 0, y: 0 });
    const svg = node("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" }, [filter]);
    document.body.append(svg);

    let drawn = "";
    const update = () => {
      const [width, height] = [el.offsetWidth, el.offsetHeight];
      const corner = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const radius = Math.min(corner, width / 2, height / 2);
      const key = `${width} ${height} ${radius}`;
      if (!width || !height || key === drawn) return;
      drawn = key;

      const box = { x: 0, y: 0, width, height };
      for (const [name, value] of Object.entries(box)) filter.setAttribute(name, String(value));
      const band = Math.min(edge, width / 2, height / 2);
      const steps: Element[] = [
        node("feImage", { ...box, href: drawMap(width, height, radius, band), preserveAspectRatio: "none", result: "map" }),
        node("feGaussianBlur", { in: "SourceGraphic", stdDeviation: blur, result: "behind" }),
      ];
      const pass = (scale: number, result: string) =>
        node("feDisplacementMap", { in: "behind", in2: "map", scale, xChannelSelector: "R", yChannelSelector: "G", result });
      if (dispersion > 0) {
        // Glass bends blue more than red, so shift each colour by its own amount and add them up.
        const channels = ["1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"];
        channels.forEach((values, i) => {
          steps.push(pass(bend * 2 * (1 + (i - 1) * dispersion * 0.5), `bent${i}`));
          steps.push(node("feColorMatrix", { in: `bent${i}`, type: "matrix", values, result: `only${i}` }));
        });
        steps.push(node("feBlend", { in: "only0", in2: "only1", mode: "screen", result: "pair" }), node("feBlend", { in: "pair", in2: "only2", mode: "screen" }));
      } else steps.push(pass(bend * 2, "bent"));
      filter.replaceChildren(...steps);
      // Setting it again makes the browser pick up the new map.
      el.style.backdropFilter = "";
      el.style.backdropFilter = `url(#${id}) saturate(1.25)`;
    };
    const watch = new ResizeObserver(update);
    watch.observe(el);
    update();
    return () => {
      watch.disconnect();
      svg.remove();
      el.style.backdropFilter = "";
    };
  }, [ref, id, edge, bend, blur, dispersion]);
}
