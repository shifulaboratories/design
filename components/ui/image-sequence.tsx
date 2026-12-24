"use client";
/**
 * ImageSequence: a run of still frames that plays like a film as you scroll, forward and back, with captions along the way.
 *
 * Use when: you have a rendered product animation (30 to 120 frames) and want scrolling to turn, open or assemble it.
 *
 * Usage:
 * ```tsx
 * <ImageSequence
 *   alt="The speaker comes apart to show its parts"
 *   frames={Array.from({ length: 60 }, (_, i) => `/speaker/${i}.webp`)}
 *   captions={[{ at: 0, title: "One solid block" }, { at: 0.5, title: "Four drivers inside" }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type SequenceCaption = {
  /** Progress from 0 to 1 when this caption takes over. */
  at: number;
  title: string;
  description?: string;
};

export type ImageSequenceProps = {
  /** Image URLs in order, all the same size. */
  frames: string[];
  /** What the animation shows. */
  alt: string;
  captions?: SequenceCaption[];
  /** How long the animation lasts, in screen heights. */
  screens?: number;
  /** Frame shown when the visitor prefers reduced motion, from 0 to 1. */
  still?: number;
  className?: string;
};

export function ImageSequence({ frames, alt, captions = [], screens = 4, still = 1, className }: ImageSequenceProps) {
  const ref = React.useRef<HTMLElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const images = React.useRef<HTMLImageElement[]>([]);
  const progress = React.useRef(0);
  const [caption, setCaption] = React.useState(0);

  const draw = React.useCallback(() => {
    const el = canvas.current;
    const list = images.current;
    if (!el || !list.length) return;
    const wanted = Math.round(progress.current * (list.length - 1));
    // Until the exact frame has loaded, show the nearest one that has.
    let image: HTMLImageElement | undefined;
    for (let off = 0; off < list.length && !image; off++) {
      image = [list[wanted - off], list[wanted + off]].find((x) => x?.complete && x.naturalWidth > 0);
    }
    if (!image) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(el.clientWidth * ratio);
    const height = Math.round(el.clientHeight * ratio);
    if (el.width !== width) el.width = width;
    if (el.height !== height) el.height = height;
    const fit = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * fit;
    const h = image.naturalHeight * fit;
    const pen = el.getContext("2d");
    pen?.clearRect(0, 0, width, height);
    pen?.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  }, []);

  useScrollScene(ref, {
    rest: still,
    onProgress: (p) => {
      progress.current = p;
      draw();
      setCaption(Math.max(0, captions.findLastIndex((c) => c.at <= p)));
    },
  });

  // Load the frames once the section is about a screen away.
  React.useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        images.current = frames.map((src) => {
          const image = new Image();
          image.onload = draw;
          image.src = src;
          return image;
        });
      },
      { rootMargin: "100%" },
    );
    near.observe(el);
    const resize = new ResizeObserver(draw);
    resize.observe(el);
    return () => {
      near.disconnect();
      resize.disconnect();
      for (const image of images.current) image.onload = null;
      images.current = [];
    };
  }, [frames, draw]);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <div className="@container sticky top-0 flex h-[var(--scroll-view,100svh)] flex-col overflow-clip motion-reduce:static motion-reduce:h-auto motion-reduce:pb-10">
        <canvas ref={canvas} role="img" aria-label={alt} className="min-h-0 w-full flex-1 motion-reduce:aspect-video motion-reduce:flex-none" />
        {captions.length > 0 && (
          <>
            <ol className="sr-only motion-reduce:not-sr-only motion-reduce:mx-auto motion-reduce:grid motion-reduce:w-full motion-reduce:max-w-4xl motion-reduce:gap-6 motion-reduce:px-5 @xl:motion-reduce:grid-cols-3">
              {captions.map((c) => (
                <li key={c.title}>
                  <p className="font-medium">{c.title}</p>
                  {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
                </li>
              ))}
            </ol>
            <div aria-hidden className="relative h-36 shrink-0 text-center motion-reduce:hidden">
              {captions.map((c, i) => (
                <div
                  key={c.title}
                  className={cn(
                    "absolute inset-x-0 top-0 flex flex-col items-center gap-2 px-5 transition-[transform,opacity,visibility] duration-300",
                    i === caption ? "visible" : cn("invisible opacity-0", i < caption ? "-translate-y-4" : "translate-y-4"),
                  )}
                >
                  <p className="display text-(length:--type-heading)">{c.title}</p>
                  {c.description && <p className="max-w-md text-sm text-muted">{c.description}</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
