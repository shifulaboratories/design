"use client";
/**
 * RollingCounter: a number on 3D digit drums that spin to each new value like an odometer.
 *
 * Use when: a headline figure should arrive with weight or change live, like revenue, hours saved or sign-ups.
 *
 * Usage:
 * ```tsx
 * <RollingCounter value={1284930} prefix="$" className="text-6xl" />
 * <RollingCounter value={99.98} format={{ minimumFractionDigits: 2 }} suffix="%" />
 * ```
 */
import * as React from "react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type RollingCounterProps = {
  /** Change it and the drums roll up or down to the new number. */
  value: number;
  prefix?: string;
  suffix?: string;
  /** Number formatting: decimals, grouping and so on. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** Seconds each roll takes. */
  duration?: number;
  className?: string;
};

const FACE = 36; // degrees between digits: ten to a drum
const HEIGHT = 1.2; // em, one digit
const RADIUS = HEIGHT / 2 / Math.tan(Math.PI / 10);
const EASE = "cubic-bezier(.16,.9,.24,1)";

const turnTo = (position: number) => `translateZ(${-RADIUS.toFixed(3)}em) rotateX(${-position * FACE}deg)`;

/** The nearest drum position showing `digit`, going up or down from where the drum is now. */
function nextPosition(position: number, digit: number, up: boolean) {
  const showing = ((position % 10) + 10) % 10;
  return up ? position + ((digit - showing + 10) % 10) : position - ((showing - digit + 10) % 10);
}

function Drum({ digit, up, play, spins, duration, reduced }: { digit: number; up: boolean; play: boolean; spins: number; duration: number; reduced: boolean }) {
  const drum = React.useRef<HTMLSpanElement>(null);
  const intro = React.useRef<Animation | null>(null);
  const [state, setState] = React.useState({ digit, position: digit });
  if (state.digit !== digit) setState({ digit, position: nextPosition(state.position, digit, up) });

  // Wind the drum back on mount and hold it there until the number is on screen.
  // The server sends the real digits, so the number is right without JavaScript.
  const start = React.useRef({ digit, spins, duration });
  React.useEffect(() => {
    if (reduced || !drum.current) return;
    const { digit, spins, duration } = start.current;
    const spin = drum.current.animate([{ transform: turnTo(-spins * 10) }, { transform: turnTo(digit) }], {
      duration: duration * 1000,
      easing: EASE,
    });
    spin.pause();
    intro.current = spin;
    return () => spin.cancel();
  }, [reduced]);
  React.useEffect(() => {
    if (play && intro.current?.playState === "paused") intro.current.play();
  }, [play, reduced]);
  // A new value during the first spin ends it, so the roll to that value shows.
  React.useEffect(() => {
    if (state.position !== start.current.digit) intro.current?.cancel();
  }, [state.position]);

  return (
    <span className="relative inline-block h-[1.2em] w-[1ch] overflow-hidden [mask-image:linear-gradient(transparent,black_22%,black_78%,transparent)] [perspective:6em]">
      <span
        ref={drum}
        className="absolute inset-0 [transform-style:preserve-3d] motion-reduce:transition-none"
        style={{ transform: turnTo(state.position), transition: reduced ? undefined : `transform ${duration * 0.7}s ${EASE}` }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span
            key={n}
            className="absolute inset-0 text-center leading-[1.2em] [backface-visibility:hidden]"
            style={{ transform: `rotateX(${n * FACE}deg) translateZ(${RADIUS.toFixed(3)}em)` }}
          >
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}

export function RollingCounter({ value, prefix, suffix, format, locale = "en-US", duration = 1.8, className }: RollingCounterProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(root, { once: true, amount: 0.15 });
  const reduced = useReducedMotion();
  const [last, setLast] = React.useState({ value, up: true });
  if (last.value !== value) setLast({ value, up: value > last.value });

  const text = new Intl.NumberFormat(locale, format).format(value);
  const chars = [...text];
  return (
    <span ref={root} className={cn("relative inline-flex items-center whitespace-nowrap leading-[1.2] tabular-nums", className)}>
      <span className="sr-only">{`${prefix ?? ""}${text}${suffix ?? ""}`}</span>
      <span aria-hidden className="inline-flex items-center">
        {prefix && <span>{prefix}</span>}
        {chars.map((char, i) => {
          // Keyed from the right, so the ones stay the ones when the number gains a digit.
          const place = chars.length - i;
          return /\d/.test(char) ? (
            <Drum
              key={place}
              digit={Number(char)}
              up={last.up}
              play={inView}
              spins={1 + Math.min(3, Math.floor(i / 2))}
              duration={duration + i * 0.12}
              reduced={reduced}
            />
          ) : (
            <span key={`s${place}`}>{char}</span>
          );
        })}
        {suffix && <span>{suffix}</span>}
      </span>
    </span>
  );
}
