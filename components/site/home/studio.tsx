"use client";

/** What Shifu builds for clients: three real screens that start as a stack, like the layers of the chip, and spread out as you scroll. */
import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { phase, useScrollScene } from "@/lib/motion";

export type Work = { title: string; summary: string; image: string; href: string };

export function Studio({ title, description, work, children }: { title: string; description: string; work: Work[]; children: React.ReactNode }) {
  const root = React.useRef<HTMLElement>(null);
  useScrollScene(root, { rest: 1 });
  const flat = phase(0.12, 0.72);
  return (
    <section
      ref={root}
      id="built-by-shifu"
      style={{ "--p": 0, "--flat": flat } as React.CSSProperties}
      className="scroll-mt-14 md:h-[200svh] md:motion-reduce:h-auto"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-10 px-5 py-24 md:sticky md:top-0 md:min-h-svh md:gap-[min(3.5rem,5svh)] md:overflow-clip md:pt-20 md:pb-8 md:motion-reduce:static">
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="display text-[clamp(2.5rem,min(7vw,11svh),5.5rem)]! text-balance">{title}</h2>
          <p className="max-w-lg text-pretty text-muted">{description}</p>
        </div>
        <ul className="grid w-full gap-12 perspective-[1800px] md:grid-cols-3 md:gap-6">
          {work.map((w, i) => (
            <li key={w.title} style={{ "--i": i - 1, zIndex: 3 - i } as React.CSSProperties} className="group relative flex flex-col gap-4 transform-3d">
              <div className="aspect-16/10 overflow-hidden border border-border bg-surface transition-colors group-hover:border-foreground md:[transform:translateX(calc((1_-_var(--flat))_*_var(--i)_*_-104%))_translateY(calc((1_-_var(--flat))_*_(var(--i)_*_3.4rem_+_2rem)))_rotateX(calc((1_-_var(--flat))_*_56deg))_rotateZ(calc((1_-_var(--flat))_*_-34deg))] md:motion-reduce:transform-none">
                {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
                <img src={w.image} alt="" width={1200} height={750} loading="lazy" decoding="async" className="size-full object-cover object-top" />
              </div>
              <div className="flex flex-col gap-1 md:opacity-[clamp(0,(var(--flat)_-_0.7)_*_4,1)] md:motion-reduce:opacity-100">
                <h3 className="font-medium">
                  <Link href={w.href} className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                    {w.title}
                  </Link>
                </h3>
                <p className="max-w-sm text-sm text-muted">{w.summary}</p>
              </div>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </section>
  );
}
