"use client";

/** The end of the line: the liquid comes back, floods the factory and asks for an order. */
import * as React from "react";
import { useFrame } from "@/lib/motion";

const WIDE = 1200;
const TALL = 160;

/** The liquid's surface: a few waves that grow while the page is moving. */
function surface(time: number, swell: number, shift: number) {
  let path = `M0 ${TALL}`;
  for (let x = 0; x <= WIDE; x += 20) {
    const u = x / WIDE;
    const y = Math.sin(u * 7 + time * 0.9 + shift) * 20 + Math.sin(u * 13 - time * 1.3 + shift * 2) * 9 + swell * (Math.sin(u * 4.2 + shift) * 34 + Math.sin(u * 19 + time * 2.1) * 10);
    path += `L${x} ${(TALL * 0.55 + y).toFixed(1)}`;
  }
  return `${path}L${WIDE} ${TALL}Z`;
}

export function Order({ title, description, action, href }: { title: string; description: string; action: string; href: string }) {
  const wave = React.useRef<SVGSVGElement>(null);
  const last = React.useRef({ y: 0, swell: 0 });
  useFrame(wave, (dt, time) => {
    const top = wave.current!.getBoundingClientRect().top;
    const speed = Math.min(1, Math.abs(top - last.current.y) / Math.max(dt, 0.008) / 2200);
    last.current.y = top;
    last.current.swell += (speed - last.current.swell) * (1 - Math.exp(-dt * 4));
    wave.current!.querySelectorAll("path").forEach((path, i) => path.setAttribute("d", surface(time, last.current.swell, i * 1.9)));
  });
  return (
    <section className="relative z-10 -mt-[100svh] flex min-h-svh flex-col bg-accent pt-[8svh] text-accent-foreground motion-reduce:mt-32">
      <svg ref={wave} aria-hidden viewBox={`0 0 ${WIDE} ${TALL}`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-full -mb-px h-[clamp(5rem,16svh,10rem)] w-full text-accent">
        <path d={surface(0, 0.3, 0)} fill="currentColor" opacity="0.45" />
        <path d={surface(0, 0.3, 1.9)} fill="currentColor" />
      </svg>
      <div className="mx-auto flex w-full max-w-[96rem] flex-1 flex-col justify-center gap-6 px-5 py-[8svh] md:gap-10 md:px-10">
        <h2 className="display max-w-[9ch] text-[clamp(3.5rem,min(21vw,26svh),15rem)]! leading-[0.88]! text-balance">{title}</h2>
        <p className="max-w-md text-pretty md:text-xl!">{description}</p>
      </div>
      <a
        href={href}
        className="group relative isolate flex shrink-0 items-center justify-between overflow-hidden bg-background px-5 py-[3svh] text-[clamp(1.5rem,min(4vw,6svh),4rem)] leading-none font-medium tracking-tight text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent md:px-10"
      >
        <span aria-hidden className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-foreground transition-transform duration-500 ease-out group-hover:scale-y-100 motion-reduce:transition-none" />
        <span className="transition-colors duration-300 group-hover:text-background">{action}</span>
        <span aria-hidden className="text-accent transition-transform duration-500 ease-out group-hover:translate-x-2 motion-reduce:transition-none">→</span>
      </a>
    </section>
  );
}
