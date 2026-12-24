"use client";
/**
 * GiantFooter: a footer that ends in your name, set as wide as the page. The letters rise as you reach the bottom and stretch up toward the cursor.
 *
 * Use when: a marketing or studio site should end on a strong last impression rather than a list of links.
 *
 * Usage:
 * ```tsx
 * <GiantFooter
 *   word="Shifu"
 *   headline="Let's build something."
 *   cta={{ label: "Start a project", href: "/contact" }}
 *   columns={[{ title: "Studio", links: [{ label: "Work", href: "/work" }] }]}
 *   note="© 2026 Shifu"
 * />
 * ```
 */
import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, lerp, useFrame, useReducedMotion } from "@/lib/motion";

export type FooterColumn = { title: string; links: { label: string; href: string }[] };

export type GiantFooterProps = {
  /** Set across the full width. Three to nine letters look best. */
  word: string;
  headline?: string;
  cta?: { label: string; href: string };
  columns?: FooterColumn[];
  /** Last line, like the copyright. */
  note?: string;
  className?: string;
};

const focus = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
/** Height of the letters' own box, as a share of their size: cut close, so they stand on the edge, with room for tails like g's. */
const boxFor = (word: string) => (/[gjpqyQ]/.test(word) ? 0.98 : 0.76);

export function GiantFooter({ word, headline, cta, columns = [], note, className }: GiantFooterProps) {
  const line = React.useRef<HTMLDivElement>(null);
  const pointer = React.useRef({ x: 0, y: 0, on: false });
  const springs = React.useRef<{ up: number; upSpeed: number; tall: number; tallSpeed: number }[]>([]);
  const middles = React.useRef<number[]>([]);
  const reduced = useReducedMotion();
  const letters = [...word];

  // Fit the word to the page, whatever the font.
  React.useEffect(() => {
    const el = line.current;
    if (!el) return;
    const fit = () => {
      const inner = el.firstElementChild as HTMLElement;
      inner.style.fontSize = "100px";
      const size = (el.clientWidth / inner.offsetWidth) * 100 * 0.985;
      inner.style.fontSize = "";
      el.style.setProperty("--size", `${size.toFixed(2)}px`);
      const left = el.getBoundingClientRect().left;
      middles.current = [...inner.children].map((letter) => {
        const box = letter.getBoundingClientRect();
        return box.left + box.width / 2 - left;
      });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [word]);

  useFrame(line, (dt) => {
    const el = line.current!;
    const box = el.getBoundingClientRect();
    // How much of the word shows above the bottom of the screen, or of the box it scrolls in.
    const bottom = Math.min(window.innerHeight, Number(el.dataset.edge) || Infinity);
    const seen = clamp((bottom - box.top) / Math.max(1, box.height));
    const near = pointer.current;
    [...el.firstElementChild!.children].forEach((node, i) => {
      const letter = node.firstElementChild as HTMLElement;
      const s = (springs.current[i] ??= { up: 0, upSpeed: 0, tall: 0, tallSpeed: 0 });
      const go = clamp((seen - 0.12 - i * 0.05) * 60);
      const reach = Math.max(box.height * 1.1, 120);
      const far = near.on ? Math.abs(near.x - box.left - (middles.current[i] ?? 0)) / reach : 9;
      const high = near.on ? clamp((box.bottom - near.y) / box.height, 0, 1.6) : 0;
      const pull = Math.exp(-far * far * 3.2) * lerp(0.2, 0.62, high / 1.6);
      // Two springs a letter: one lifts it into place, one stretches it.
      for (let left = Math.min(dt, 0.05); left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        s.upSpeed += ((go - s.up) * 95 - s.upSpeed * 11) * h;
        s.up += s.upSpeed * h;
        s.tallSpeed += ((pull - s.tall) * 170 - s.tallSpeed * 12) * h;
        s.tall += s.tallSpeed * h;
      }
      const lean = near.on ? clamp((near.x - box.left - (middles.current[i] ?? 0)) / reach, -1, 1) * s.tall * -7 : 0;
      letter.style.transform = `translateY(${((1 - s.up) * 104).toFixed(2)}%) rotateX(${((1 - s.up) * -50).toFixed(2)}deg) scaleY(${(1 + s.tall).toFixed(4)}) skewX(${lean.toFixed(2)}deg)`;
      letter.style.setProperty("--heat", clamp(s.tall * 2.1).toFixed(3));
    });
  });

  return (
    <footer
      onPointerMove={(e) => (pointer.current = { x: e.clientX, y: e.clientY, on: e.pointerType !== "touch" || e.buttons > 0 })}
      onPointerLeave={() => (pointer.current.on = false)}
      className={cn("@container overflow-clip bg-background px-[clamp(1.25rem,3cqi,2rem)] pt-16 text-foreground", className)}
    >
      <div className="flex flex-col gap-12 @3xl:flex-row @3xl:justify-between">
        <div className="max-w-xl">
          {headline && <h2 className="display text-4xl text-balance @3xl:text-6xl">{headline}</h2>}
          {cta && (
            <a
              href={cta.href}
              className="group/cta mt-8 inline-flex h-12 items-center gap-2 rounded-control bg-primary px-6 font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
            >
              {cta.label}
              <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5 motion-reduce:transition-none" />
            </a>
          )}
        </div>
        {columns.length > 0 && (
          <nav aria-label="Footer" className="flex flex-wrap gap-x-16 gap-y-8">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm text-muted">{column.title}</h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a href={link.href} className={cn("font-medium underline-offset-4 hover:underline", focus)}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        )}
      </div>
      {note && <p className="mt-14 text-sm text-muted">{note}</p>}

      {/* Room above the letters to stretch into. */}
      <div ref={line} aria-hidden className="display relative mt-[max(2rem,9cqw)] w-full select-none" style={{ "--size": `${(170 / Math.max(3, letters.length)).toFixed(1)}cqw`, height: `calc(var(--size) * ${boxFor(word)})` } as React.CSSProperties}>
        <div style={{ lineHeight: boxFor(word) }} className="absolute top-0 left-0 flex text-[length:var(--size)] whitespace-pre">
          {letters.map((letter, i) => (
            <span key={i} className="block perspective-[1200px]">
              <span
                data-letter={letter}
                style={reduced ? undefined : { color: "color-mix(in oklab, var(--accent) calc(var(--heat, 0) * 100%), var(--foreground))" }}
                className="block origin-bottom will-change-transform before:content-[attr(data-letter)]"
              />
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
