"use client";
/**
 * DynamicIsland: one dark pill that reshapes itself around whatever is happening now. It springs
 * between sizes while the old content blurs out and the new content comes into focus.
 *
 * Use when: live status needs one steady place, like a call, a timer, an upload, playback or a result.
 *
 * Usage:
 * ```tsx
 * <DynamicIsland
 *   view={uploading ? "upload" : "idle"}
 *   views={[
 *     { id: "idle", label: "All quiet", content: <Clock /> },
 *     { id: "upload", label: "Uploading 3 files", content: <UploadRow /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type IslandView = {
  id: string;
  /** Read out when the island switches to this view, like "Call from Ana". */
  label: string;
  /** Sizes itself: the island takes the shape of this content. */
  content: React.ReactNode;
  /** Corner radius in pixels. Defaults to a full pill, up to 34. */
  round?: number;
};

export type DynamicIslandProps = {
  views: IslandView[];
  /** The `id` of the view to show. */
  view: string;
  className?: string;
};

/** Room around the content, so the pill can overshoot its size without being cut off. */
const SLACK = 28;

export function DynamicIsland({ views, view, className }: DynamicIslandProps) {
  const active = views.find((v) => v.id === view) ?? views[0];
  const shell = React.useRef<HTMLDivElement>(null);
  const skin = React.useRef<HTMLDivElement>(null);
  const shown = React.useRef<HTMLDivElement>(null);
  const ready = React.useRef(false);

  const spring = useSpring(
    { width: 0, height: 0, round: 22 },
    ({ width, height, round }) => {
      const el = skin.current;
      if (!el || !width) return;
      const side = Math.max(0, (el.offsetWidth - width) / 2);
      const bottom = Math.max(0, el.offsetHeight - SLACK - height);
      // Clipping a fixed box is far cheaper than resizing one, and the text never reflows.
      el.style.clipPath = `inset(${SLACK}px ${side}px ${bottom}px round ${clamp(round, 0, height / 2)}px)`;
    },
    // Width leads and height trails, which is what makes it look poured.
    { perValue: { width: { stiffness: 330, damping: 23 }, height: { stiffness: 260, damping: 19 }, round: { stiffness: 260, damping: 26 } } },
  );

  React.useLayoutEffect(() => {
    const el = shown.current;
    if (!el) return;
    const fit = () => {
      const size = { width: el.offsetWidth, height: el.offsetHeight, round: active.round ?? Math.min(el.offsetHeight / 2, 34) };
      if (!size.width) return;
      if (ready.current) spring.to(size);
      else spring.jump(size);
      ready.current = true;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    // The clip is measured from the shell, which changes when any view does.
    if (skin.current) watch.observe(skin.current);
    return () => watch.disconnect();
  }, [spring, active.id, active.round]);

  return (
    <div ref={shell} className={cn("@container relative flex w-full justify-center drop-shadow-[0_10px_18px_rgb(0_0_0/0.3)]", className)}>
      <p role="status" className="sr-only">
        {active.label}
      </p>
      <div ref={skin} className="grid justify-items-center bg-foreground text-background" style={{ margin: -SLACK, padding: SLACK, clipPath: "inset(50%)" }}>
        {views.map((v) => {
          const on = v.id === active.id;
          return (
            <div
              key={v.id}
              ref={on ? shown : undefined}
              inert={!on}
              className={cn(
                "col-start-1 row-start-1 h-fit w-max max-w-[100cqw] origin-top transition-[opacity,filter,scale] motion-reduce:transition-none",
                on ? "delay-75 duration-300" : "scale-75 opacity-0 blur-md duration-150",
              )}
            >
              {v.content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
