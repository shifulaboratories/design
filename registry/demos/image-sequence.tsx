"use client";

import { ArrowDown } from "lucide-react";
import { ImageSequence } from "@/components/ui/image-sequence";

/**
 * Draws one frame of a block that turns and comes apart, as an SVG image.
 * Stands in for frames exported from a 3D tool: pass their URLs instead.
 */
function drawFrame(t: number) {
  const angle = 0.5 + t * Math.PI * 1.5;
  const open = Math.sin(Math.min(1, t * 1.6) * (Math.PI / 2)) * 46;
  const project = (x: number, y: number, z: number) => {
    const rx = x * Math.cos(angle) - z * Math.sin(angle);
    const rz = x * Math.sin(angle) + z * Math.cos(angle);
    return `${(400 + rx).toFixed(1)},${(240 + y * 0.86 + rz * 0.45).toFixed(1)}`;
  };
  const plates = [
    { y: 2, size: 120, hue: 258 },
    { y: 1, size: 104, hue: 228 },
    { y: 0, size: 112, hue: 200 },
    { y: -1, size: 104, hue: 318 },
    { y: -2, size: 120, hue: 20 },
  ];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const shapes = plates.map(({ y, size, hue }) => {
    const middle = y * (30 + open);
    const face = (list: number[][], light: number) =>
      `<polygon points="${list.map(([x, py, z]) => project(x, py, z)).join(" ")}" fill="hsl(${hue} 78% ${light}%)" stroke="hsl(${hue} 78% ${light}%)" stroke-linejoin="round" stroke-width="6"/>`;
    const sides = corners.map(([x, z], i) => {
      const [x2, z2] = corners[(i + 1) % 4];
      const facing = (x + x2) * Math.sin(angle) + (z + z2) * Math.cos(angle);
      if (facing <= 0) return "";
      const light = 38 + 14 * Math.max(0, ((x + x2) * Math.cos(angle) - (z + z2) * Math.sin(angle)) / 2);
      return face([[x * size, middle - 12, z * size], [x2 * size, middle - 12, z2 * size], [x2 * size, middle + 12, z2 * size], [x * size, middle + 12, z * size]], light);
    });
    return sides.join("") + face(corners.map(([x, z]) => [x * size, middle - 12, z * size]), 66);
  });
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">${shapes.join("")}</svg>`)}`;
}

const frames = Array.from({ length: 60 }, (_, i) => drawFrame(i / 59));

export default function ImageSequenceDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.6"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <ImageSequence
        frames={frames}
        alt="A solid block turns and separates into five coloured plates"
        captions={[
          { at: 0, title: "It looks like one thing", description: "A single screen your team opens each morning." },
          { at: 0.35, title: "It is five, working together", description: "Site, CRM, quotes, jobs and billing." },
          { at: 0.72, title: "Take only what you need", description: "Each part works alone and joins the rest later." },
        ]}
      />
    </div>
  );
}
