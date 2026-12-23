/**
 * Motion helpers shared by the animated components: reduced motion, in-view checks, a frame
 * loop, a smoothed pointer, scroll progress and drag-to-spin. No dependencies besides React.
 *
 * Every hook hands values to a callback instead of React state, so a component can write them
 * to a style or a canvas without re-rendering on each frame. Loops stop by themselves when
 * nothing moves, when the element is off screen and when the person prefers reduced motion.
 */
import * as React from "react";

type ElementRef = React.RefObject<Element | null>;

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
/** Moves `current` towards `target`, equally fast at any frame rate. Higher `speed` is snappier; 8 to 14 feels natural. */
export const damp = (current: number, target: number, speed: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-speed * dt));

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (notify: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** True when the person asked for less motion. Render a still version that shows the same content. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** The latest callback in a ref, so an inline function doesn't restart an effect on every render. */
function useLatest<T>(value: T) {
  const ref = React.useRef(value);
  React.useEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Runs `step` once per frame until it returns false. `dt` is in seconds, capped so a background tab doesn't cause a jump. */
export function createLoop(step: (dt: number) => boolean) {
  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    frame = 0;
    if (step(dt)) frame = requestAnimationFrame(tick);
    else last = 0;
  };
  return {
    start() {
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    },
  };
}

function watchView(el: Element, onChange: (inView: boolean) => void, options?: IntersectionObserverInit) {
  const observer = new IntersectionObserver((entries) => onChange(entries[entries.length - 1].isIntersecting), options);
  observer.observe(el);
  return () => observer.disconnect();
}

/** Whether the element is on screen. Use `once` for entrance animations, and a `margin` like "200px" to get ready early. */
export function useInView(
  ref: ElementRef,
  { once = false, margin = "0px", amount = 0 }: { once?: boolean; margin?: string; amount?: number } = {},
) {
  const [inView, setInView] = React.useState(false);
  const done = once && inView;
  React.useEffect(() => {
    if (!ref.current || done) return;
    return watchView(ref.current, setInView, { rootMargin: margin, threshold: amount });
  }, [ref, done, margin, amount]);
  return inView;
}

/**
 * Calls `onFrame(dt, elapsed)`, in seconds, on every frame while the element is on screen.
 * It never runs with reduced motion, so draw one good still frame yourself in that case.
 */
export function useFrame(ref: ElementRef, onFrame: (dt: number, elapsed: number) => void, active = true) {
  const latest = useLatest(onFrame);
  const reduced = useReducedMotion();
  const on = active && !reduced;
  const elapsed = React.useRef(0);
  React.useEffect(() => {
    if (!ref.current || !on) return;
    const loop = createLoop((dt) => {
      elapsed.current += dt;
      latest.current(dt, elapsed.current);
      return true;
    });
    const unwatch = watchView(ref.current, (inView) => (inView ? loop.start() : loop.stop()));
    return () => {
      unwatch();
      loop.stop();
    };
  }, [ref, on, latest]);
}

/** `x` and `y` run from 0 to 1 across the element. `active` eases from 0 to 1 as the pointer enters, and back as it leaves. */
export type PointerState = { x: number; y: number; active: number };

/**
 * Follows the pointer over an element with smoothing, and eases back to the centre when it leaves.
 * Put the ref on an element that doesn't move: measuring a tilting element makes it jitter.
 * Never fires with reduced motion.
 */
export function usePointer(
  ref: ElementRef,
  onMove: (pointer: PointerState) => void,
  { speed = 10, disabled = false }: { speed?: number; disabled?: boolean } = {},
) {
  const latest = useLatest(onMove);
  const reduced = useReducedMotion();
  const on = !disabled && !reduced;
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const now: PointerState = { x: 0.5, y: 0.5, active: 0 };
    const goal: PointerState = { ...now };
    const keys = ["x", "y", "active"] as const;
    const loop = createLoop((dt) => {
      let moving = false;
      for (const key of keys) {
        now[key] = damp(now[key], goal[key], speed, dt);
        if (Math.abs(now[key] - goal[key]) < 0.001) now[key] = goal[key];
        else moving = true;
      }
      latest.current({ ...now });
      return moving;
    });
    const move = (event: Event) => {
      const { clientX, clientY } = event as PointerEvent;
      const box = el.getBoundingClientRect();
      goal.x = clamp((clientX - box.left) / (box.width || 1));
      goal.y = clamp((clientY - box.top) / (box.height || 1));
      goal.active = 1;
      loop.start();
    };
    const rest = () => latest.current({ x: 0.5, y: 0.5, active: 0 });
    const leave = () => {
      Object.assign(goal, { x: 0.5, y: 0.5, active: 0 });
      loop.start();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      loop.stop();
      rest();
    };
  }, [ref, on, speed, latest]);
}

/**
 * Reports how far an element has scrolled through the window, from 0 to 1.
 * - "cover": 0 as its top edge enters at the bottom, 1 as its bottom edge leaves at the top.
 * - "contain": 0 as its top reaches the top of the window, 1 as its bottom reaches the bottom.
 *   Use it on a tall wrapper around a sticky child.
 *
 * It still reports with reduced motion, because scrolling is the person's own movement.
 * Check useReducedMotion() and skip anything that zooms, spins or slides.
 */
export function useScrollProgress(ref: ElementRef, onProgress: (progress: number) => void, range: "cover" | "contain" = "cover") {
  const latest = useLatest(onProgress);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = -1;
    const loop = createLoop(() => {
      const box = el.getBoundingClientRect();
      const view = window.innerHeight;
      const progress =
        range === "cover"
          ? clamp((view - box.top) / (view + box.height))
          : clamp(-box.top / Math.max(1, box.height - view));
      if (progress !== last) latest.current((last = progress));
      return false;
    });
    loop.start();
    // Capture, so scrolling inside any container counts too.
    window.addEventListener("scroll", loop.start, { capture: true, passive: true });
    window.addEventListener("resize", loop.start);
    return () => {
      window.removeEventListener("scroll", loop.start, { capture: true });
      window.removeEventListener("resize", loop.start);
      loop.stop();
    };
  }, [ref, range, latest]);
}

/** Degrees. `y` turns left and right, `x` tips up and down. */
export type SpinState = { x: number; y: number };

/**
 * Drag an element to spin it, with momentum. Returns `spinTo` and `spinBy` for buttons and arrow keys.
 * Vertical swipes keep scrolling the page unless `tip` is above 0. With reduced motion, dragging still
 * works but nothing turns by itself, coasts or eases.
 */
export function useDragSpin(
  ref: React.RefObject<HTMLElement | null>,
  onSpin: (angle: SpinState) => void,
  {
    initial = 0,
    initialTip = 0,
    sensitivity = 0.5,
    auto = 0,
    tip = 0,
    snap = 0,
    onSnap,
    disabled = false,
  }: {
    /** Starting turn, in degrees. */
    initial?: number;
    /** Starting tip, in degrees. */
    initialTip?: number;
    /** Degrees turned per pixel dragged. */
    sensitivity?: number;
    /** Degrees per second it turns by itself while on screen. Pauses on hover, focus and drag. */
    auto?: number;
    /** Furthest it can tip up or down, in degrees. 0 locks it to turning left and right. */
    tip?: number;
    /** After a drag, settle on the nearest multiple of this many degrees, like 90 for a cube. 0 lets it stop anywhere. */
    snap?: number;
    /** Called with the turn it is settling on, in degrees. */
    onSnap?: (angle: number) => void;
    disabled?: boolean;
  } = {},
) {
  const latest = useLatest(onSpin);
  const latestSnap = useLatest(onSnap);
  const reduced = useReducedMotion();
  const now = React.useRef<SpinState>({ x: initialTip, y: initial });
  const goal = React.useRef<SpinState | null>(null);
  const wake = React.useRef(() => {});

  React.useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    const angle = now.current;
    let velocity = { x: 0, y: 0 };
    let drag: { id: number; x: number; y: number; at: number } | null = null;
    let held = false;
    let visible = false;
    const spin = reduced ? 0 : auto;
    const limit = (x: number) => clamp(x, -tip, tip);

    const loop = createLoop((dt) => {
      if (drag) return false;
      if (goal.current) {
        const to = goal.current;
        const speed = reduced ? Infinity : 9;
        angle.x = damp(angle.x, to.x, speed, dt);
        angle.y = damp(angle.y, to.y, speed, dt);
        if (Math.abs(angle.x - to.x) + Math.abs(angle.y - to.y) < 0.05) {
          Object.assign(angle, to);
          goal.current = null;
        }
        latest.current({ ...angle });
        return !!goal.current || (visible && spin !== 0 && !held);
      }
      const idle = visible && !held ? spin : 0;
      velocity.y = damp(velocity.y, idle, 3, dt);
      velocity.x = damp(velocity.x, 0, 3, dt);
      angle.y += velocity.y * dt;
      angle.x = limit(angle.x + velocity.x * dt);
      latest.current({ ...angle });
      return visible && (idle !== 0 || Math.abs(velocity.y) + Math.abs(velocity.x) > 0.5);
    });
    wake.current = loop.start;

    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp };
      velocity = { x: 0, y: 0 };
      goal.current = null;
    };
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      // Capture on the first move rather than on press, so buttons inside still get their click.
      if (!el.hasPointerCapture(drag.id)) el.setPointerCapture(drag.id);
      const dy = (event.clientX - drag.x) * sensitivity;
      const dx = tip ? -(event.clientY - drag.y) * sensitivity : 0;
      const dt = Math.max((event.timeStamp - drag.at) / 1000, 1 / 240);
      velocity = { x: lerp(velocity.x, dx / dt, 0.4), y: lerp(velocity.y, dy / dt, 0.4) };
      angle.y += dy;
      if (tip) angle.x = limit(angle.x + dx);
      Object.assign(drag, { x: event.clientX, y: event.clientY, at: event.timeStamp });
      latest.current({ ...angle });
    };
    const up = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      // Letting go after a pause shouldn't throw it.
      if (reduced || event.timeStamp - drag.at > 80) velocity = { x: 0, y: 0 };
      drag = null;
      if (snap) {
        goal.current = { x: angle.x, y: Math.round((angle.y + velocity.y * 0.2) / snap) * snap };
        latestSnap.current?.(goal.current.y);
        velocity = { x: 0, y: 0 };
      }
      loop.start();
    };
    const hold = () => {
      held = true;
    };
    const release = () => {
      held = el.matches(":hover") || el.contains(document.activeElement);
      if (!held) loop.start();
    };

    const previousTouch = el.style.touchAction;
    el.style.touchAction = tip ? "none" : "pan-y";
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerenter", hold);
    el.addEventListener("pointerleave", release);
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", release);
    const unwatch = watchView(el, (inView) => {
      visible = inView;
      if (inView) loop.start();
    });
    return () => {
      el.style.touchAction = previousTouch;
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerenter", hold);
      el.removeEventListener("pointerleave", release);
      el.removeEventListener("focusin", hold);
      el.removeEventListener("focusout", release);
      unwatch();
      loop.stop();
      wake.current = () => {};
    };
  }, [ref, reduced, disabled, sensitivity, auto, tip, snap, latest, latestSnap]);

  const spinTo = React.useCallback((y: number, x = now.current.x) => {
    goal.current = { x, y };
    wake.current();
  }, []);
  const spinBy = React.useCallback((y: number, x = 0) => {
    const from = goal.current ?? now.current;
    goal.current = { x: from.x + x, y: from.y + y };
    wake.current();
  }, []);
  return { spinTo, spinBy };
}
