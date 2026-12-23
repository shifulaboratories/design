"use client";
/**
 * TextScramble: text whose letters spin through random characters and lock into place one by one.
 *
 * Use when: a headline, label or link should decode itself as it appears, on hover, or when its words change.
 *
 * Usage:
 * ```tsx
 * <h1><TextScramble text="Systems that run themselves" /></h1>
 * <a href="/work"><TextScramble text="See the work" trigger="hover" /></a>
 * ```
 */
import * as React from "react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type TextScrambleProps = {
  /** The final text. Changing it scrambles into the new words. */
  text: string;
  /**
   * `view` plays when it scrolls into view, `hover` when the pointer or keyboard focus reaches it
   * (or the link or button around it), `both` does both.
   * @default "view"
   */
  trigger?: "view" | "hover" | "both";
  /** Seconds until the last letter locks. */
  duration?: number;
  /** Characters to spin through. By default letters spin through letters and digits through digits. */
  characters?: string;
  className?: string;
};

const LOWER = "abcdefghknopqrsuvxyz";
const UPPER = "ABCDEFGHKLNOPRSTUVXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "#%&/<>*+=?";

function randomGlyph(char: string, characters?: string) {
  const own = /[0-9]/.test(char) ? DIGITS : char === char.toLowerCase() ? LOWER : UPPER;
  // An occasional symbol keeps it reading as code rather than as a typo.
  const set = characters || (Math.random() < 0.2 ? SYMBOLS : own);
  return set[Math.floor(Math.random() * set.length)];
}

/** Scrambles every [data-char] in `root`, locking them left to right. Returns a function that stops it. */
function scramble(root: HTMLElement, seconds: number, characters?: string) {
  const chars = [...root.querySelectorAll<HTMLElement>("[data-char]")];
  const total = seconds * 1000;
  // Each letter locks a little off the beat, so the line doesn't fill like a progress bar.
  const locks = chars.map((_, i) => total * (0.25 + 0.75 * ((i + Math.random()) / chars.length)));
  const spin = (el: HTMLElement) => (el.dataset.glyph = randomGlyph(el.textContent ?? "", characters));
  chars.forEach(spin);

  let frame = 0;
  let start = 0;
  let last = 0;
  const tick = (now: number) => {
    start ||= now;
    if (now - last > 45) {
      last = now;
      let left = 0;
      chars.forEach((el, i) => {
        if (el.dataset.glyph === undefined) return;
        if (now - start < locks[i]) {
          left++;
          spin(el);
          return;
        }
        delete el.dataset.glyph;
        el.animate(
          [{ transform: "perspective(4em) rotateX(-80deg)", opacity: 0.3 }, { transform: "perspective(4em) rotateX(0)", opacity: 1 }],
          { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
      });
      if (!left) return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    chars.forEach((el) => delete el.dataset.glyph);
  };
}

export function TextScramble({ text, trigger = "view", duration = 1.1, characters, className }: TextScrambleProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(root, { once: true, amount: 0.15 });
  const reduced = useReducedMotion();
  const onView = trigger !== "hover";
  const onHover = trigger !== "view";
  const first = React.useRef(true);

  // Plays on entering view, and again whenever the text changes.
  React.useEffect(() => {
    const el = root.current;
    if (!el || reduced || !inView) return;
    const isFirst = first.current;
    first.current = false;
    if (isFirst && !onView) return;
    return scramble(el, duration, characters);
  }, [text, inView, reduced, onView, duration, characters]);

  React.useEffect(() => {
    const el = root.current;
    if (!el || reduced || !onHover) return;
    // Inside a link or button, the whole control sets it off, for the keyboard too.
    const host = el.closest<HTMLElement>("a, button") ?? el;
    let stop: (() => void) | undefined;
    const play = () => {
      stop?.();
      stop = scramble(el, duration * 0.6, characters);
    };
    host.addEventListener("pointerenter", play);
    host.addEventListener("focus", play);
    return () => {
      stop?.();
      host.removeEventListener("pointerenter", play);
      host.removeEventListener("focus", play);
    };
  }, [text, reduced, onHover, duration, characters]);

  return (
    <span ref={root} className={cn("relative", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, w) => (
          <React.Fragment key={w}>
            {w > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((char, i) => (
                // The real letter keeps its space while a random one is drawn over it, so nothing shifts.
                <span
                  key={i}
                  data-char=""
                  className={cn(
                    "relative inline-block data-glyph:invisible data-glyph:before:visible data-glyph:before:absolute data-glyph:before:left-1/2 data-glyph:before:-translate-x-1/2 data-glyph:before:content-[attr(data-glyph)]",
                    // On a button the accent may not stand out, so hover-only text keeps its own colour.
                    onView && "data-glyph:before:text-accent",
                  )}
                >
                  {char}
                </span>
              ))}
            </span>
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
