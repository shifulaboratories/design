"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Renders its children only once they come near the viewport.
 *
 * The server sends a sized placeholder instead of the markup, so a grid of
 * fifty live previews costs the first paint and hydration almost nothing.
 * Once a preview has mounted it stays mounted.
 */
export function LazyMount({
  children,
  className,
  rootMargin = "400px 0px",
  eager = false,
}: {
  children: React.ReactNode;
  className?: string;
  rootMargin?: string;
  /** Render on the server too. Use for the first few items, which are on screen at load. */
  eager?: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [shown, setShown] = React.useState(eager);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    if (typeof IntersectionObserver === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no observer: render straight away
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown, rootMargin]);

  return (
    <div ref={ref} className={cn("size-full", className)}>
      {shown ? (
        children
      ) : (
        <div aria-hidden className="size-full animate-pulse bg-surface-2/40 motion-reduce:animate-none" />
      )}
    </div>
  );
}
