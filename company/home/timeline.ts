/** When everything on the home page happens, in screens of scrolling. */
import { clamp, phase } from "@/lib/motion";

export type Span = readonly [from: number, to: number];

export const at = {
  /** The mark falls and sets as the keyboard. */
  land: [0, 1.35],
  /** Then one thing melts into the next. The gaps between are for using the real one. */
  card: [1.85, 3.25],
  chart: [3.75, 5.15],
  flood: [5.65, 7.35],
  /** Waves of metal, each leaving the website in another theme. */
  waves: [[7.95, 8.85], [9.35, 10.25]],
  /** How long the section is pinned. The studio section rises over the last screen of it. */
  end: 11.5,
} satisfies Record<string, Span | Span[] | number>;

/** How far through a span the story is, from 0 to 1. */
export const part = (story: number, [a, b]: Span) => clamp((story - a) / (b - a));

/** The same in CSS, for the section's own `--p`. */
export const during = (from: number, to: number) => phase(from / at.end, to / at.end);
