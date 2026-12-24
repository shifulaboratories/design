"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const styles = [
  { slug: "cobalt", name: "Cobalt", colours: ["#f6f6f7", "#164cf4"] },
  { slug: "editorial", name: "Editorial", colours: ["#f7f5f0", "#a8201a"] },
  { slug: "field", name: "Field", colours: ["#f3f5f4", "#0e5c48"] },
  { slug: "console", name: "Console", colours: ["#0b0b0d", "#8e80f6"] },
];

/** The library's own gallery, in whichever style the visitor picks. */
export function LibraryPreview() {
  const [style, setStyle] = React.useState(0);
  // Pictures of the other styles are fetched once someone shows interest.
  const [keen, setKeen] = React.useState(false);
  return (
    <figure onPointerEnter={() => setKeen(true)} onFocus={() => setKeen(true)}>
      <div className="relative aspect-[2000/1268] overflow-hidden border border-border bg-surface">
        {styles.map((s, i) =>
          i === 0 || keen || i === style ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.slug}
              src={`/library/${s.slug}.webp`}
              srcSet={`/library/${s.slug}-s.webp 1000w, /library/${s.slug}.webp 2000w`}
              sizes="(min-width: 80rem) 1240px, 100vw"
              width={2000}
              height={1268}
              alt={i === style ? `The gallery of a company called Northwind in the ${s.name} style: its name in large type, its colours, and live components below.` : ""}
              fetchPriority={i === 0 ? "high" : undefined}
              className={cn("absolute inset-0 size-full object-cover object-top transition-opacity duration-500 motion-reduce:transition-none", i === style ? "opacity-100" : "opacity-0")}
            />
          ) : null,
        )}
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-2 text-sm text-muted">One library, any style:</span>
        {styles.map((s, i) => (
          <button
            key={s.slug}
            type="button"
            aria-pressed={i === style}
            onClick={() => setStyle(i)}
            className={cn(
              "inline-flex h-11 items-center gap-2.5 border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              i === style ? "border-foreground text-foreground" : "border-border text-muted hover:border-foreground hover:text-foreground",
            )}
          >
            <span aria-hidden className="flex size-4 overflow-hidden rounded-full border border-border">
              {s.colours.map((c) => (
                <span key={c} className="flex-1" style={{ background: c }} />
              ))}
            </span>
            {s.name}
          </button>
        ))}
      </figcaption>
    </figure>
  );
}
