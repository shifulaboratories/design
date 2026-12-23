/** Where things sit on the stage of the "Site builds itself" page, and the camera its keyboard is seen through. */

/** The turn of the keyboard at rest. */
export const YAW = -0.2;
export const PITCH = 0.92;

export type Spot = { x: number; y: number; width: number; height: number };

/** Where an element is on screen inside another, by its middle. */
export function spotIn(root: HTMLElement, el: HTMLElement | null): Spot {
  const a = root.getBoundingClientRect(), b = el?.getBoundingClientRect() ?? a;
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, width: Math.max(1, b.width), height: Math.max(1, b.height) };
}

/** The same from layout alone, so an element that is turned or moved by a transform still says where it belongs. */
export function placeIn(root: HTMLElement, el: HTMLElement): Spot {
  let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
  for (let at: HTMLElement | null = el; at && at !== root; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft + (at === el ? 0 : at.clientLeft);
    y += at.offsetTop + (at === el ? 0 : at.clientTop);
  }
  return { x, y, width: Math.max(1, el.offsetWidth), height: Math.max(1, el.offsetHeight) };
}

/** How the keyboard fills its spot: the camera's distance, the middle, and pixels per key width at a distance of 1. */
export const keyboardLens = (spot: Spot) => ({
  far: Math.max(15, (24.5 * spot.height) / spot.width),
  scale: spot.height * 1.7,
  x: spot.x,
  y: spot.y - spot.height * 0.03,
});
