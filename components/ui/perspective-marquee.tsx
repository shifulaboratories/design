"use client";
/**
 * PerspectiveMarquee: rows of large text that run off into the distance.
 *
 * Use when: a page needs a bold, moving band between sections, to repeat a promise or list services, cities or clients.
 *
 * Usage:
 * ```tsx
 * <PerspectiveMarquee rows={[["Websites", "CRM", "Automation"], ["Know the trade", "Do the work"]]} />
 * ```
 */
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type PerspectiveMarqueeProps = {
  /** One list of phrases per row. Rows run in alternating directions. */
  rows: string[][];
  /**
   * `right` and `left` recede to that side like a long wall. `floor` lies flat and recedes upward.
   * @default "right"
   */
  recede?: "right" | "left" | "floor";
  /** Seconds for a phrase list to pass once. */
  speed?: number;
  className?: string;
};

const planes = {
  right: { transform: "rotateY(48deg)", origin: "0% 50%", mask: "linear-gradient(to right, transparent, black 6%, black 55%, transparent 96%)" },
  left: { transform: "rotateY(-48deg)", origin: "100% 50%", mask: "linear-gradient(to left, transparent, black 6%, black 55%, transparent 96%)" },
  floor: { transform: "rotateX(52deg)", origin: "50% 100%", mask: "linear-gradient(to top, black 50%, transparent 98%)" },
};

const COPIES = 4; // enough to fill the far end, which shows more of the row than the near end

function Row({ items, reverse, speed, running, quiet }: { items: string[]; reverse: boolean; speed: number; running: boolean; quiet: boolean }) {
  return (
    <div
      className="flex w-max will-change-transform"
      style={{ animation: `sd-recede ${speed * COPIES}s linear infinite ${reverse ? "reverse" : ""}`, animationPlayState: running ? "running" : "paused" }}
    >
      {[0, 1].map((half) => (
        <div key={half} className="flex shrink-0">
          {Array.from({ length: COPIES }, (_, c) =>
            items.map((item, i) => (
              <span
                key={`${c}-${i}`}
                className={cn(
                  "flex items-center whitespace-nowrap after:mx-[0.35em] after:size-[0.16em] after:rounded-pill after:bg-accent after:content-['']",
                  quiet ? "text-muted" : "text-foreground",
                )}
              >
                {item}
              </span>
            )),
          )}
        </div>
      ))}
    </div>
  );
}

export function PerspectiveMarquee({ rows, recede = "right", speed = 14, className }: PerspectiveMarqueeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.1 });
  const reduced = useReducedMotion();
  const [paused, setPaused] = React.useState(false);
  const plane = planes[recede];
  const Icon = paused ? Play : Pause;
  return (
    <div ref={root} className={cn("@container relative w-full overflow-hidden bg-background py-10", className)}>
      <style href="sd-perspective-marquee" precedence="default">{`@keyframes sd-recede{to{transform:translateX(-50%)}}`}</style>
      <ul className="sr-only">
        {rows.flat().map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      <div aria-hidden className="overflow-hidden [perspective:700px]" style={{ maskImage: plane.mask, perspectiveOrigin: "50% 50%" }}>
        <div className="display flex flex-col gap-[0.12em] text-6xl @xl:text-8xl" style={{ transform: plane.transform, transformOrigin: plane.origin }}>
          {rows.map((items, r) => (
            <Row key={r} items={items} reverse={r % 2 === 1} speed={speed} running={inView && !paused && !reduced} quiet={r % 2 === 1} />
          ))}
        </div>
      </div>
      {!reduced && (
        <button
          type="button"
          aria-label={paused ? "Play moving text" : "Pause moving text"}
          onClick={() => setPaused((p) => !p)}
          className="absolute bottom-3 right-3 inline-flex size-9 items-center justify-center rounded-control border border-border bg-surface text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Icon aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
