"use client";
/**
 * FlipWallMenu: the page turns over tile by tile into a wall-sized picture with the menu on it.
 * Pointing at a link sends the next picture rippling out from there, like a card stunt in a stadium.
 *
 * Use when: a brand with striking photography wants the menu to be a show of its own.
 *
 * Usage:
 * ```tsx
 * <FlipWallMenu
 *   items={[
 *     { label: "Collection", href: "/collection", image: "/collection.jpg" },
 *     { label: "Stores", href: "/stores", image: "/stores.jpg" },
 *   ]}
 * >
 *   <YourPage />
 * </FlipWallMenu>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useReducedMotion } from "@/lib/motion";
import { useMenu } from "@/lib/menu";

export type FlipWallMenuItem = {
  label: string;
  href: string;
  /** Fills the whole wall while its link is hovered or focused. */
  image: string;
  /** Marks the page you are on. Its picture shows first. */
  current?: boolean;
};

export type FlipWallMenuProps = {
  items: FlipWallMenuItem[];
  /** The page behind the menu. */
  children?: React.ReactNode;
  openLabel?: string;
  closeLabel?: string;
  /** About how wide a tile is, in pixels. Smaller tiles make a finer ripple and more work for the browser. */
  tile?: number;
  /** Fill the nearest box instead of the screen. Give `className` a height. */
  contained?: boolean;
  /** Opens by itself the first time it is on screen. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

type Tile = { box: HTMLDivElement; faces: HTMLElement[]; x: number; y: number; shown: number; want: number; wait: number; t: number; turns: number };
/** No picture: the page shows through. */
const PAGE = -1;
const FLIP = 0.62;
/** Pixels per second the ripple travels. */
const RIPPLE = 1500;

export function FlipWallMenu({ items, children, openLabel = "Menu", closeLabel = "Close", tile = 128, contained = false, defaultOpen, onOpenChange, className }: FlipWallMenuProps) {
  const { open, change, root, button, panel } = useMenu({ defaultOpen, onOpenChange, contained });
  const id = React.useId();
  const reduced = useReducedMotion();
  const wall = React.useRef<HTMLDivElement>(null);
  const first = Math.max(0, items.findIndex((item) => item.current));
  const picture = React.useRef(PAGE);
  const flip = React.useRef<(to: number, from?: { x: number; y: number }) => void>(() => {});
  const images = items.map((item) => item.image).join("\n");

  React.useEffect(() => {
    const el = wall.current;
    if (!el) return;
    const urls = images.split("\n");
    let tiles: Tile[] = [];
    let size = { w: 0, h: 0 };
    const shapes = urls.map(() => 1);
    let gone = false;

    /** Gives a face its piece of the picture, cropped as object-fit: cover would. */
    const paint = (face: HTMLElement, t: Tile, image: number) => {
      face.style.visibility = image === PAGE ? "hidden" : "visible";
      if (image === PAGE) return;
      const w = Math.max(size.w, size.h * shapes[image]);
      const h = w / shapes[image];
      face.style.backgroundImage = `url("${urls[image]}")`;
      face.style.backgroundSize = `${w}px ${h}px`;
      face.style.backgroundPosition = `${(size.w - w) / 2 - t.box.offsetLeft + 1}px ${(size.h - h) / 2 - t.box.offsetTop + 1}px`;
    };
    const pose = (t: Tile) => {
      const k = t.t < 1 ? t.t * t.t * (3 - 2 * t.t) : 1;
      const lift = Math.sin(k * Math.PI);
      t.box.style.transform = `translateZ(${(lift * 70).toFixed(1)}px) rotateX(${((t.turns - 1 + k) * 180).toFixed(1)}deg)`;
      t.box.style.setProperty("--shade", (lift * 0.55).toFixed(3));
    };
    const settle = (t: Tile, image: number) => {
      Object.assign(t, { shown: image, want: image, wait: 0, t: 1, turns: 0 });
      paint(t.faces[0], t, image);
      paint(t.faces[1], t, PAGE);
      t.box.style.transform = "";
      t.box.style.setProperty("--shade", "0");
    };

    const loop = createLoop((dt) => {
      let busy = false;
      for (const t of tiles) {
        if (t.t < 1) {
          t.t = Math.min(1, t.t + dt / FLIP);
          pose(t);
          if (t.t === 1) paint(t.faces[(t.turns + 1) % 2], t, PAGE);
          busy = true;
        } else if (t.want !== t.shown) {
          busy = true;
          if ((t.wait -= dt) > 0) continue;
          t.shown = t.want;
          t.turns++;
          t.t = 0;
          paint(t.faces[t.turns % 2], t, t.shown);
        }
      }
      return busy;
    });

    const build = () => {
      const next = { w: el.clientWidth, h: el.clientHeight };
      if (!next.w || (next.w === size.w && next.h === size.h)) return;
      size = next;
      const cols = Math.max(3, Math.round(size.w / tile));
      const rows = Math.max(3, Math.round(size.h / (size.w / cols)));
      // Whole pixels, or hairlines show between tiles.
      const cuts = (length: number, n: number) => Array.from({ length: n }, (_, i) => `${Math.round(((i + 1) * length) / n) - Math.round((i * length) / n)}px`).join(" ");
      el.style.gridTemplate = `${cuts(size.h, rows)} / ${cuts(size.w, cols)}`;
      el.replaceChildren(
        ...Array.from({ length: cols * rows }, () => {
          const box = document.createElement("div");
          box.className = "relative transform-3d";
          for (const back of [false, true]) {
            // A pixel over the edge each way, so neighbours meet without a seam.
            const face = document.createElement("div");
            face.className = "absolute -inset-px backface-hidden after:absolute after:inset-0 after:bg-black after:opacity-(--shade)";
            if (back) face.style.transform = "rotateX(180deg)";
            box.append(face);
          }
          return box;
        }),
      );
      tiles = [...el.children].map((child) => {
        const box = child as HTMLDivElement;
        const t: Tile = { box, faces: [...box.children] as HTMLElement[], x: box.offsetLeft + box.offsetWidth / 2, y: box.offsetTop + box.offsetHeight / 2, shown: PAGE, want: PAGE, wait: 0, t: 1, turns: 0 };
        settle(t, picture.current);
        return t;
      });
    };
    build();
    const watch = new ResizeObserver(build);
    watch.observe(el);
    urls.forEach((url, i) => {
      const image = new Image();
      image.onload = () => {
        if (gone) return;
        shapes[i] = image.naturalWidth / image.naturalHeight;
        for (const t of tiles) if (t.shown === i) paint(t.faces[t.turns % 2], t, i);
      };
      image.src = url;
    });

    flip.current = (to, from) => {
      picture.current = to;
      const at = from ?? { x: size.w, y: 0 };
      for (const t of tiles) {
        if (reduced) settle(t, to);
        else if (t.want !== to) {
          t.want = to;
          t.wait = Math.hypot(t.x - at.x, t.y - at.y) / RIPPLE;
        }
      }
      loop.start();
    };
    return () => {
      gone = true;
      watch.disconnect();
      loop.stop();
    };
  }, [images, tile, reduced]);

  React.useEffect(() => {
    if (open !== (picture.current !== PAGE)) flip.current(open ? first : PAGE);
  }, [open, first]);

  const point = (i: number, e: React.SyntheticEvent<HTMLElement>) => {
    if (!open || picture.current === i) return;
    const [box, link] = [wall.current!.getBoundingClientRect(), e.currentTarget.getBoundingClientRect()];
    flip.current(i, { x: clamp(link.right - box.left, 0, box.width), y: link.top + link.height / 2 - box.top });
  };
  const at = contained ? "absolute" : "fixed";

  return (
    <div ref={root} className={cn("relative w-full text-foreground", contained && "overflow-clip", className)}>
      <div inert={open} className={cn(contained && "h-full")}>
        {children}
      </div>
      <div className={cn("@container-[size] pointer-events-none inset-0 z-50 overflow-clip", at)}>
        {/* Behind the tiles once they are up, so gaps in a ripple show dark and not the page. */}
        <div aria-hidden className={cn("absolute inset-0 bg-black", open ? "opacity-100 transition-opacity delay-1000 duration-300 motion-reduce:transition-none" : "opacity-0")} />
        <div ref={wall} aria-hidden className="absolute inset-0 grid perspective-[1100px]" />
        <div ref={panel} id={id} inert={!open} className={cn("absolute inset-0 flex items-end p-[clamp(1.25rem,5cqi,4rem)]", open && "pointer-events-auto")}>
          <nav aria-label={openLabel} className="max-w-full">
            <ul className="flex flex-col items-start gap-1.5 perspective-[900px]">
              {items.map((item, i) => (
                <li
                  key={item.label}
                  className={cn(
                    "max-w-full origin-top backface-hidden transition-[transform,opacity] motion-reduce:transition-none",
                    open ? "duration-700 ease-[cubic-bezier(0.2,1.5,0.4,1)]" : "-rotate-x-100 opacity-0 duration-200",
                  )}
                  style={{ transitionDelay: open ? `${620 + i * 80}ms` : "0ms" }}
                >
                  <a
                    href={item.href}
                    aria-current={item.current ? "page" : undefined}
                    onPointerEnter={(e) => point(i, e)}
                    onFocus={(e) => point(i, e)}
                    onClick={() => change(false)}
                    className="display block bg-background px-[0.4em] py-[0.16em] text-[clamp(1.75rem,min(5.6cqi,8cqh),4rem)] transition-[padding,background-color,color] duration-300 hover:bg-accent hover:pl-[0.9em] hover:text-accent-foreground focus-visible:bg-accent focus-visible:pl-[0.9em] focus-visible:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background motion-reduce:transition-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => change(!open)}
          className="pointer-events-auto absolute top-5 right-5 h-12 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground shadow-ui focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {open ? closeLabel : openLabel}
        </button>
      </div>
    </div>
  );
}
