"use client";

import * as React from "react";
import { RippleRail } from "@/components/ui/ripple-rail";

const sections = [
  { id: "rail-light", label: "Chasing light", note: "2 min", image: "/art/dunes-w.webp", text: "Get up before the wind does. For about twenty minutes the ridges are sharp enough to cut paper, and then the day smooths them over again." },
  { id: "rail-height", label: "Gaining height", note: "3 min", image: "/art/peaks-w.webp", text: "The first hour is always the worst. After that your legs stop complaining and start keeping time, and the valley turns into a map of itself." },
  { id: "rail-water", label: "By the water", note: "4 min", image: "/art/tide-w.webp", text: "Tide tables are the only timetable that matters here. Miss the low one and the path is gone until supper." },
  { id: "rail-stone", label: "Warm stone", note: "2 min", image: "/art/arches-w.webp", text: "Every wall in town is the colour of something you could eat. Sit against one at five o'clock and it gives the whole afternoon back." },
  { id: "rail-home", label: "Going home", note: "1 min", image: "/art/folds.webp", text: "Pack the wet things last. Leave the shells. Write down the name of the bakery before you forget it." },
];

export default function RippleRailDemo() {
  const page = React.useRef<HTMLDivElement>(null);
  return (
    <div className="relative h-[600px] overflow-clip bg-background">
      {/* The page that scrolls. When the whole window scrolls, drop this box and the scroller prop. */}
      <div ref={page} tabIndex={0} role="region" aria-label="Field notes" data-thumb-scroll="0.32" className="h-full overflow-x-hidden overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        <article className="mx-auto max-w-2xl py-12 pr-24 pl-6">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="py-8">
              <h3 className="display text-4xl">{s.label}</h3>
              {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
              <img src={s.image} alt="" className="mt-6 aspect-[16/10] w-full rounded-ui object-cover" />
              <p className="mt-6 text-lg leading-relaxed">{s.text}</p>
            </section>
          ))}
        </article>
      </div>
      <RippleRail label="On this page" sections={sections} scroller={page} className="absolute! top-1/2 right-4 -translate-y-1/2" />
    </div>
  );
}
