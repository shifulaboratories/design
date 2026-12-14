/**
 * WCAG 2.x contrast helpers. Used by tests/contrast.test.ts to check every
 * theme's token pairs, so a new or edited theme can't ship unreadable text.
 */

export type RGBA = [number, number, number, number];

/** Parses #rgb, #rrggbb, #rrggbbaa and rgb(r g b / a) or rgb(r, g, b). */
export function parseColor(input: string): RGBA {
  const s = input.trim();
  if (s.startsWith("#")) {
    let h = s.slice(1);
    if (h.length === 3) h = [...h].map((c) => c + c).join("");
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  const m = s.match(/^rgba?\(([^)]+)\)$/);
  if (!m) throw new Error(`Unsupported colour: ${input}`);
  const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [parts[0], parts[1], parts[2], parts[3] ?? 1];
}

/** Composites `top` over an opaque `bottom`, optionally at an extra opacity (Tailwind's bg-x/12). */
export function over(top: string | RGBA, bottom: string | RGBA, opacity = 1): RGBA {
  const t = typeof top === "string" ? parseColor(top) : top;
  const b = typeof bottom === "string" ? parseColor(bottom) : bottom;
  const a = t[3] * opacity;
  return [0, 1, 2].map((i) => t[i] * a + b[i] * (1 - a)).concat(1) as RGBA;
}

function luminance([r, g, b]: RGBA) {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** Contrast ratio of `fg` drawn on an opaque `bg`. Translucent fg is composited first. */
export function contrast(fg: string | RGBA, bg: string | RGBA): number {
  const back = typeof bg === "string" ? parseColor(bg) : bg;
  const front = over(fg, back);
  const [a, b] = [luminance(front), luminance(back)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
