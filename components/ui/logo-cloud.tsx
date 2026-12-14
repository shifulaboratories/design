import * as React from "react";
import { cn } from "@/lib/utils";

/** An endless, edge-faded marquee of names or logos. Pauses on hover. */
export function LogoCloud({
  label,
  items,
  speed = 40,
  className,
}: {
  label?: string;
  items: React.ReactNode[];
  /** Seconds per loop. */
  speed?: number;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-6 py-12", className)}>
      <style>{`@keyframes sd-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){.sd-marquee{animation:none!important;flex-wrap:wrap;justify-content:center;width:auto}.sd-marquee>[aria-hidden=true]{display:none}}`}</style>
      {label && <p className="label text-center text-muted">{label}</p>}
      <div className="group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <div
          className="sd-marquee flex w-max gap-14 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
          style={{ animation: `sd-marquee ${speed}s linear infinite` }}
        >
          {[...items, ...items].map((item, i) => (
            <div
              key={i}
              aria-hidden={i >= items.length}
              className="display flex shrink-0 items-center text-2xl text-muted transition-colors hover:text-foreground"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
