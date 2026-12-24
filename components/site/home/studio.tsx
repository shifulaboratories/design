"use client";

/**
 * What Shifu builds for clients. Liquid in the brand colour rises over the website before it and fills the
 * screen. Then each kind of work takes a turn, with a real screen dealt on top of the last one.
 */
import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { clamp, useFrame, usePointer, useReducedMotion, useScrollProgress } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Work = { title: string; summary: string; image: string; href: string };

const WIDE = 1200;
const TALL = 160;

/** The liquid's surface: waves of a few lengths, which grow while the page is moving. */
function surface(time: number, swell: number, shift: number) {
  let path = `M0 ${TALL}`;
  for (let x = 0; x <= WIDE; x += 20) {
    const u = x / WIDE;
    const y =
      Math.sin(u * 7 + time * 0.9 + shift) * 20 +
      Math.sin(u * 13 - time * 1.3 + shift * 2) * 9 +
      Math.sin(u * 4.2 + shift) * swell * 34 +
      Math.sin(u * 19 + time * 2.1) * swell * 10;
    path += `L${x} ${(TALL * 0.55 + y).toFixed(1)}`;
  }
  return `${path}L${WIDE} ${TALL}Z`;
}

function Surface() {
  const ref = React.useRef<SVGSVGElement>(null);
  const last = React.useRef({ y: 0, swell: 0 });
  useFrame(ref, (dt, time) => {
    const top = ref.current!.getBoundingClientRect().top;
    const speed = Math.min(1, Math.abs(top - last.current.y) / Math.max(dt, 0.008) / 2200);
    last.current.y = top;
    last.current.swell += (speed - last.current.swell) * (1 - Math.exp(-dt * 4));
    ref.current!.querySelectorAll("path").forEach((path, i) => path.setAttribute("d", surface(time, last.current.swell, i * 1.9)));
  });
  return (
    <svg ref={ref} aria-hidden viewBox={`0 0 ${WIDE} ${TALL}`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-full -mb-px h-[clamp(5rem,16svh,10rem)] w-full text-accent">
      <path d={surface(0, 0.3, 0)} fill="currentColor" opacity="0.45" />
      <path d={surface(0, 0.3, 1.9)} fill="currentColor" />
    </svg>
  );
}

export function Studio({ title, description, work, action, href }: { title: string; description: string; work: Work[]; action: string; href: string }) {
  const root = React.useRef<HTMLElement>(null);
  const deck = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [on, setOn] = React.useState(0);
  const show = (at: number) => {
    root.current?.style.setProperty("--at", at.toFixed(4));
    setOn(Math.round(at));
  };
  const last = work.length - 1;
  /** Each screen rests before the next is dealt. */
  const goTo = useScrollProgress(
    root,
    (p) => {
      const t = clamp((p - 0.08) / 0.8) * last;
      const step = Math.min(last - 1, Math.floor(t));
      show(step + clamp((t - step - 0.3) / 0.6));
    },
    "contain",
    { speed: 14, rest: 0 },
  );
  usePointer(root, ({ x, y }) => {
    deck.current?.style.setProperty("--x", (x - 0.5).toFixed(3));
    deck.current?.style.setProperty("--y", (y - 0.5).toFixed(3));
  });

  return (
    <section
      ref={root}
      id="built-by-shifu"
      style={{ "--at": 0 } as React.CSSProperties}
      className="relative z-10 -mt-[100svh] h-[300svh] scroll-mt-0 bg-accent text-accent-foreground motion-reduce:mt-32 motion-reduce:h-auto"
    >
      <Surface />
      <div className="sticky top-0 flex h-svh min-h-[36rem] flex-col overflow-clip pt-14 motion-reduce:static motion-reduce:h-auto">
        <div className="mx-auto flex min-h-0 w-full max-w-[96rem] flex-1 flex-col gap-[3svh] px-5 pt-[3svh] pb-[3svh] md:px-10 md:pt-[5svh]">
          <h2 className="display text-[clamp(2.5rem,min(10.4vw,19svh),12rem)]! leading-[0.9]! text-balance">{title}</h2>
          <div className="grid min-h-0 flex-1 gap-[3svh] max-md:grid-rows-[auto_minmax(0,1fr)_auto] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-end md:gap-12">
            <div className="flex h-full flex-col justify-between gap-[3svh] max-md:contents">
              <p className="max-w-sm text-pretty max-md:row-start-1 max-md:text-sm md:text-lg">{description}</p>
              <ol className="flex flex-col max-md:row-start-3">
              {work.map((w, i) => (
                <li key={w.title} className="border-t-2 border-accent-foreground">
                  <Link
                    href={w.href}
                    onFocus={() => (reduced ? show(i) : on !== i && goTo(0.08 + (0.8 * i) / last))}
                    onPointerEnter={() => reduced && show(i)}
                    className="group block py-[1.4svh] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-foreground"
                  >
                    <h3 className="flex items-center justify-between text-[clamp(1.75rem,min(4.4vw,7svh),4.5rem)] leading-none font-medium tracking-tight">
                      <span className={cn("transition-transform duration-500 ease-out motion-reduce:transition-none", on === i && "translate-x-[0.18em]")}>{w.title}</span>
                      <span aria-hidden className={cn("text-[0.6em] transition-[transform,opacity] duration-300 motion-reduce:transition-none", on === i ? "opacity-100" : "-translate-x-3 opacity-0 group-hover:translate-x-0 group-hover:opacity-100")}>
                        →
                      </span>
                    </h3>
                    <div className={cn("grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:grid-rows-[1fr] motion-reduce:transition-none", on === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                      <p className="max-w-md overflow-hidden text-pretty max-md:text-sm">
                        <span className="block pt-[1.2svh]">{w.summary}</span>
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
              </ol>
            </div>
            <div ref={deck} aria-hidden className="relative h-full min-h-0 max-md:row-start-2 perspective-[1600px] motion-reduce:h-[24rem]">
              {work.map((w, i) => (
                <div
                  key={w.title}
                  style={{ "--i": i, zIndex: i } as React.CSSProperties}
                  // `--off` is how far this screen still has to come; `--under` is how many lie on top of it.
                  className="absolute inset-0 flex items-center justify-center [--off:clamp(0,var(--i)_-_var(--at),1)] [--under:clamp(0,var(--at)_-_var(--i),2)]"
                >
                  <div
                    style={{
                      transform:
                        "translate3d(calc(var(--under) * -3%), calc(var(--off) * 110svh - var(--under) * 5%), calc(var(--under) * -90px)) rotateY(calc(-13deg + var(--x, 0) * 14deg)) rotateX(calc(7deg - var(--y, 0) * 10deg + var(--off) * -30deg)) rotateZ(calc(2deg + var(--off) * 16deg - var(--under) * 3deg))",
                    }}
                    className="aspect-16/10 max-h-full w-full overflow-hidden bg-background shadow-[0_3rem_5rem_-1.5rem_rgb(0_0_0/0.55)] motion-reduce:w-auto"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
                    <img src={w.image} alt="" width={1200} height={750} loading="lazy" decoding="async" className="size-full object-cover object-top" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <a
          href={href}
          className="group relative isolate flex shrink-0 items-center justify-between overflow-hidden bg-background px-5 py-[2.6svh] text-[clamp(1.5rem,min(4vw,6svh),4rem)] leading-none font-medium tracking-tight text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent md:px-10"
        >
          <span aria-hidden className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-foreground transition-transform duration-500 ease-out group-hover:scale-y-100 motion-reduce:transition-none" />
          <span className="transition-colors duration-300 group-hover:text-background">{action}</span>
          <span aria-hidden className="text-accent transition-transform duration-500 ease-out group-hover:translate-x-2 motion-reduce:transition-none">→</span>
        </a>
      </div>
    </section>
  );
}
