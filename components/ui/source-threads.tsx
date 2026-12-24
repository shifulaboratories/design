"use client";
/**
 * SourceThreads: an answer you can check. Point at a claim and its source flies out of the stack, the exact words light up, and a glowing thread ties the two together.
 *
 * Use when: an AI answer cites documents or web pages and people should land on the words behind each claim.
 *
 * Usage:
 * ```tsx
 * <SourceThreads
 *   answer={["Yes. ", { text: "Pets are welcome in cabins 1 to 4.", source: "rules", quote: "Dogs may stay in cabins one to four" }]}
 *   sources={[{ id: "rules", title: "House rules", from: "lakecabins.example", text: "Dogs may stay in cabins one to four, on a lead near the water." }]}
 * />
 * ```
 */
import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useInView, useReducedMotion } from "@/lib/motion";

export type Claim = {
  text: string;
  /** Which source backs it. */
  source: string;
  /** The exact words in that source's text to light up. */
  quote: string;
};
export type SourcePage = {
  id: string;
  title: string;
  /** Where it is from, like a website or a file name. */
  from: string;
  text: string;
  href?: string;
};

export type SourceThreadsProps = {
  /** The answer in order: plain text, and claims that have a source. */
  answer: (string | Claim)[];
  sources: SourcePage[];
  /** Go through the claims once by itself until someone joins in. */
  tour?: boolean;
  className?: string;
};

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** A thread between two moving points, with some slack that swings and settles. */
function useThread(root: React.RefObject<HTMLElement | null>, path: React.RefObject<SVGGElement | null>, active: number) {
  React.useEffect(() => {
    const el = root.current, group = path.current;
    if (!el || !group) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [halo, line, bead] = group.children as unknown as SVGPathElement[];
    const slack = { y: 90, v: 0 };
    let age = 0;
    const draw = (dt: number) => {
      age += dt;
      const from = el.querySelector(`[data-claim="${active}"]`), to = el.querySelector(`[data-quote="${active}"]`);
      // A quote over several lines is met where it comes closest to the edge.
      const words = to && [...to.getClientRects()].reduce((a, b) => (b.left < a.left - 4 ? b : a)), start = from?.getBoundingClientRect(), box = el.getBoundingClientRect();
      group.style.opacity = words && start ? "1" : "0";
      if (!words || !start) return false;
      const x0 = start.left + start.width / 2 - box.left, y0 = start.bottom - box.top;
      const beside = words.left > start.right;
      // Stacked on a phone, the thread stops at the top of the page, so it never crosses the title.
      const page = to!.closest("article")!.getBoundingClientRect();
      const x1 = beside ? words.left - box.left - 3 : clamp(x0, 28, box.width - 28), y1 = (beside ? words.top + words.height / 2 : page.top) - box.top;
      const far = Math.hypot(x1 - x0, y1 - y0);
      const goal = beside ? Math.min(74, far * 0.2) : 0;
      if (still) slack.y = goal;
      else {
        slack.v += ((goal - slack.y) * 90 - slack.v * 7) * dt;
        slack.y += slack.v * dt;
      }
      const d = beside
        ? `M${x0} ${y0}C${x0 + 8} ${y0 + slack.y + 26} ${x1 - far * 0.42} ${y1 + slack.y} ${x1} ${y1}`
        : `M${x0} ${y0}C${x0 + slack.y * 0.5} ${y0 + (y1 - y0) * 0.45} ${x1 - slack.y * 0.5} ${y1 - (y1 - y0) * 0.45} ${x1} ${y1}`;
      for (const p of [halo, line, bead]) p.setAttribute("d", d);
      // It is thrown across, then a bead of light runs along it.
      const thrown = still ? 1 : clamp((age - 0.12) / 0.5);
      for (const p of [halo, line]) p.style.strokeDashoffset = String(1 - (1 - (1 - thrown) ** 3));
      const run = clamp((age - 0.6) / 0.9);
      bead.style.strokeDashoffset = String(0.12 - run * 1.12);
      bead.style.opacity = still || run >= 1 ? "0" : "1";
      return age < 3.2;
    };
    const loop = createLoop((dt) => draw(still ? 0 : dt) && !still);
    // Follow the page while it is still flying into place.
    const settle = still ? 0 : window.setTimeout(loop.start, 1200);
    loop.start();
    const resize = new ResizeObserver(() => (still || age > 3 ? (loop.start(), undefined) : undefined));
    resize.observe(el);
    return () => {
      clearTimeout(settle);
      resize.disconnect();
      loop.stop();
    };
  }, [root, path, active]);
}

export function SourceThreads({ answer, sources, tour = true, className }: SourceThreadsProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const thread = React.useRef<SVGGElement>(null);
  const claims = React.useMemo(() => answer.filter((a): a is Claim => typeof a !== "string"), [answer]);
  const [active, setActive] = React.useState(0);
  const [joined, setJoined] = React.useState(false);
  const inView = useInView(root, { amount: 0.4 });
  const reduced = useReducedMotion();
  useThread(root, thread, active);

  React.useEffect(() => {
    if (!tour || joined || reduced || !inView || active >= claims.length - 1) return;
    const timer = setTimeout(() => setActive((a) => a + 1), 2800);
    return () => clearTimeout(timer);
  }, [tour, joined, reduced, inView, active, claims.length]);

  const show = (i: number) => {
    setJoined(true);
    setActive(i);
  };
  const claim = claims[active];
  const front = Math.max(0, sources.findIndex((s) => s.id === claim?.source));
  // Numbers count sources in the order the answer uses them.
  const order = [...new Set(claims.map((c) => c.source))];

  return (
    <div className={cn("@container w-full max-w-4xl overflow-x-clip text-foreground", className)}>
      <div ref={root} className="relative grid gap-x-14 gap-y-10 @2xl:grid-cols-2 @2xl:items-center">
        <p className="relative z-20 text-lg leading-loose tracking-tight text-pretty">
          {answer.map((part, i) => {
            if (typeof part === "string") return <React.Fragment key={i}>{part}</React.Fragment>;
            const c = claims.indexOf(part);
            const on = c === active;
            const source = sources.find((s) => s.id === part.source);
            return (
              <React.Fragment key={i}>
                <span
                  onPointerEnter={(e) => e.pointerType === "mouse" && show(c)}
                  onClick={() => show(c)}
                  className={cn("cursor-pointer rounded-[4px] box-decoration-clone px-0.5 py-0.5 transition-colors motion-reduce:transition-none duration-300", on ? "bg-accent/15" : "hover:bg-surface-2")}
                >
                  {part.text}
                </span>
                <button
                  type="button"
                  data-claim={c}
                  aria-pressed={on}
                  aria-label={`Source ${order.indexOf(part.source) + 1}: ${source?.title}`}
                  onClick={() => show(c)}
                  onFocus={() => show(c)}
                  className={cn(
                    "relative ml-1 inline-grid size-6 cursor-pointer place-items-center rounded-full border align-[-0.2em] text-xs leading-none font-semibold tabular-nums transition-colors motion-reduce:transition-none",
                    ring,
                    on ? "border-transparent bg-accent text-accent-foreground" : "border-border bg-surface text-muted hover:text-foreground",
                  )}
                >
                  {order.indexOf(part.source) + 1}
                </button>
              </React.Fragment>
            );
          })}
        </p>

        <div className="relative mx-auto h-104 w-full max-w-84 [perspective:1100px]">
          <div className="absolute inset-0 transform-3d">
            {sources.map((s, i) => {
              const place = (i - front + sources.length) % sources.length;
              const mine = claims.flatMap((c, k) => (c.source === s.id ? [{ ...c, k }] : []));
              const quoted = mine.find((c) => c.k === active) ?? mine[0];
              const at = quoted ? s.text.indexOf(quoted.quote) : -1;
              return (
                <article
                  key={s.id}
                  data-place={place}
                  aria-hidden={place > 0}
                  inert={place > 0}
                  className="sd-source-page absolute inset-x-0 top-8 flex h-92 flex-col rounded-ui border border-border bg-surface p-5 shadow-ui"
                  style={{ "--place": Math.min(place, 3), "--lean": `${(i % 2 ? 1 : -1) * (2 + i)}deg` } as React.CSSProperties}
                >
                  <header className="flex items-center gap-2.5 border-b border-border pb-3">
                    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius)*0.5)] bg-surface-2 text-xs font-semibold">{order.indexOf(s.id) + 1 || i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{s.title}</span>
                      <span className="block truncate text-xs text-muted">{s.from}</span>
                    </span>
                    {s.href && (
                      <a href={s.href} aria-label={`Open ${s.title}`} className={cn("grid size-8 shrink-0 place-items-center rounded-control text-muted hover:bg-surface-2 hover:text-foreground", ring)}>
                        <ArrowUpRight aria-hidden className="size-4" />
                      </a>
                    )}
                  </header>
                  <p className="mt-4 overflow-hidden text-sm leading-relaxed text-muted">
                    {at < 0 ? (
                      s.text
                    ) : (
                      <>
                        {s.text.slice(0, at)}
                        <mark key={quoted!.k} data-quote={place === 0 ? quoted!.k : undefined} className={cn("bg-transparent font-medium text-foreground", place === 0 && "sd-source-quote")}>
                          {quoted!.quote}
                        </mark>
                        {s.text.slice(at + quoted!.quote.length)}
                      </>
                    )}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        <svg aria-hidden className="pointer-events-none absolute inset-0 z-0 size-full overflow-visible">
          <g ref={thread} fill="none" stroke="var(--accent)" strokeLinecap="round" style={{ opacity: 0 }}>
            <path pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1} strokeWidth={9} opacity={0.18} />
            <path pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1} strokeWidth={2} />
            <path pathLength={1} strokeDasharray="0.12 1.2" strokeDashoffset={1} strokeWidth={5} />
          </g>
        </svg>
      </div>
      <style href="sd-source-threads" precedence="default">{`
        .sd-source-page {
          transform: translate3d(calc(var(--place) * 16px), calc(var(--place) * -15px), calc(var(--place) * -90px)) rotateZ(calc(var(--place) * var(--lean) * .7)) rotateY(calc(min(var(--place), 1) * -9deg));
          transition: transform .75s cubic-bezier(.3,1.2,.4,1);
        }
        @keyframes sd-source-out { 0% { transform: translate3d(16px, -15px, -90px) rotateY(-9deg) } 45% { transform: translate3d(20%, -9%, 60px) rotateY(-42deg) rotateZ(5deg) } }
        .sd-source-page[data-place="0"] { animation: sd-source-out .85s cubic-bezier(.4,0,.2,1) }
        .sd-source-quote { background: linear-gradient(color-mix(in oklab, var(--accent) 26%, transparent), color-mix(in oklab, var(--accent) 26%, transparent)) 0 0 / 100% 100% no-repeat; border-radius: 3px; box-decoration-break: clone; -webkit-box-decoration-break: clone; padding: .1em .15em; margin: 0 -.15em; animation: sd-source-mark .7s .55s cubic-bezier(.4,0,.2,1) backwards }
        @keyframes sd-source-mark { from { background-size: 0 100% } }
        @media (prefers-reduced-motion: reduce) { .sd-source-page, .sd-source-page[data-place="0"], .sd-source-quote { transition: none; animation: none } }
      `}</style>
    </div>
  );
}
