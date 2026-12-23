/**
 * Which part of the page each key turns into, and when. Everything here is a function of one number, `q`,
 * from 0 (a keyboard) to 1 (a page), so scrolling back takes the page apart again.
 */
import { keyboardKeys } from "@/components/ui/keyboard-3d";
import { clamp } from "@/lib/motion";
import { seeded } from "@/lib/scene";

export const ease = (t: number) => t * t * (3 - 2 * t);

/** Keys in the order they land. Panels come before the keys that land on them. A page part names its key in data-key. */
const order = [
  "escape", "control", "alt", "meta", "-",
  "enter", "shift", " ",
  ..."asdfghjkl",
  "tab", ",", ".", "/", "backspace",
  ..."qwertyuiop",
  "arrowleft", ..."zxcvbnm", "arrowright",
];

/** When the case has become the page's background. */
export const PAGE = 0.4;
const FIRST = 0.42;
const LAST = 0.78;
/** The share of a landing spent moving. The key then fades and leaves the real element. */
const DOWN = 0.86;

const random = seeded(21);
/** Numbers from 0 to 1 that spread out evenly instead of bunching up. */
const spread = (i: number, base: number) => {
  let out = 0;
  for (let f = 1 / base, n = i; n > 0; n = Math.floor(n / base), f /= base) out += f * (n % base);
  return out;
};
const flights = keyboardKeys.map((key, i) => {
  const at = order.indexOf(key.id) / (order.length - 1);
  return {
    leave: Math.hypot(key.x, key.z * 1.6) * 0.022 + random() * 0.03,
    land: FIRST + at * (LAST - FIRST),
    /** Its place in the cloud: across, down and towards the viewer. */
    cloud: [spread(((i * 17) % keyboardKeys.length) + 1, 2), spread(((i * 17) % keyboardKeys.length) + 1, 3), random()] as const,
    lean: [random() - 0.5, random() - 0.5, random() - 0.5] as const,
    drift: random() * 6.3,
  };
});

/** `up` runs from the keyboard to the cloud, `down` from the cloud to the page, `gone` hands over to the real element. */
export function flightOf(i: number, q: number) {
  const { leave, land, ...rest } = flights[i];
  const u = clamp((q - land) / (1 - LAST));
  return { ...rest, up: ease(clamp((q - leave) / 0.3)), down: ease(clamp(u / DOWN)), gone: clamp((u - DOWN) / (1 - DOWN)) };
}

const indexes = new Map(keyboardKeys.map((key, i) => [key.id, i]));
export const keyIndex = (id: string) => indexes.get(id) ?? -1;
