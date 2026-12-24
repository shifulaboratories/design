/** When everything on the home page happens, in screens of scrolling. */
import { clamp, phase } from "@/lib/motion";

export type Span = readonly [from: number, to: number];

export const at = {
  /** The mark falls and sets as the keyboard. */
  land: [0, 1.35],
  /** Then one thing melts into the next. The gaps between are for using the real one. */
  chip: [1.85, 3.25],
  /** The chip comes apart, then closes again before it melts. */
  open: [3.3, 4.9],
  shut: [5.3, 5.9],
  chart: [5.95, 7.35],
  flood: [7.85, 9.55],
  /** Waves of liquid, each leaving the website in another theme. */
  waves: [[10.1, 11], [11.45, 12.35]],
  /** How long the section is pinned. The studio section rises over the last screen of it. */
  end: 13.6,
} satisfies Record<string, Span | Span[] | number>;

/** How far through a span the story is, from 0 to 1. */
export const part = (story: number, [a, b]: Span) => clamp((story - a) / (b - a));

/** The same in CSS, for the section's own `--p`. */
export const during = (from: number, to: number) => phase(from / at.end, to / at.end);
