import { clamp } from "@/lib/motion";

/**
 * The story in screens of scrolling. The belt moves one place per step, and every station works between
 * moves: while one part is poured, the part before it is pressed.
 */
export const PARTS = 5;
export const MELT = [0.1, 1] as const;
export const START = 1;
export const STEP = 0.55;
export const BUILD = [4.45, 5.7] as const;
/** Each coat of paint: when it starts running down the page. */
export const COATS = [6.2, 7, 7.8];
export const COAT = 0.6;
export const SHIP = [8.6, 9.4] as const;
/** When the shipping belt moves on to the next piece of client work. */
export const NEXT = [10, 11.1];
export const TOTAL = 13.4;

export type Span = readonly [number, number];
export const ease = (t: number) => t * t * (3 - 2 * t);
export const part = (at: number, [a, b]: Span) => clamp((at - a) / (b - a));
export const smooth = (at: number, a: number, b: number) => ease(part(at, [a, b]));

/** How many places the belt has moved. */
export function belt(at: number) {
  const s = clamp((at - START) / STEP, 0, PARTS + 2);
  const i = Math.floor(s);
  return i < 1 ? 0 : Math.min(PARTS + 1, i - 1 + ease(clamp((s - i) / 0.4)));
}

/** How far a station is with the job it does in one step. */
export const job = (at: number, step: number) => clamp(((at - START) / STEP - step - 0.4) / 0.6);

/** How far the page has got through the coats: 1.5 is halfway through the second. */
export const coats = (at: number) => COATS.reduce((sum, from) => sum + part(at, [from, from + COAT]), 0);

/** How many places the shipping belt has moved. */
export const shipped = (at: number) => NEXT.reduce((sum, from) => sum + smooth(at, from, from + 0.55), 0);
