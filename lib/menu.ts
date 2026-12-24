/**
 * What every full-screen menu needs besides its looks: opening, closing, Escape, and keeping the
 * keyboard inside while it is open. No dependencies besides React.
 *
 * Put `button` on the element that opens the menu, `panel` on the box with the links and `root`
 * around everything. Give the page behind it `inert={open}` and the panel `inert={!open}`.
 */
import * as React from "react";

export type MenuOptions = {
  /** Opens by itself the first time it is on screen. It leaves the keyboard focus where it was. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The menu fills a box in the page, not the screen: the page keeps scrolling and Tab can leave. */
  contained?: boolean;
};

const REACHABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useMenu({ defaultOpen = false, onOpenChange, contained = false }: MenuOptions) {
  const [open, setOpen] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const byHand = React.useRef(false);
  const notify = React.useRef(onOpenChange);
  React.useEffect(() => {
    notify.current = onOpenChange;
  });

  const change = React.useCallback((next: boolean) => {
    byHand.current = true;
    if (!next && panel.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
    setOpen(next);
    notify.current?.(next);
  }, []);

  React.useEffect(() => {
    if (!defaultOpen || !root.current) return;
    let timer = 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      observer.disconnect();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      timer = window.setTimeout(() => !byHand.current && setOpen(true), still ? 0 : 500);
    });
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [defaultOpen]);

  React.useEffect(() => {
    if (!open) return;
    let frame = 0;
    if (byHand.current) {
      const first = panel.current?.querySelector<HTMLElement>("[aria-current]") ?? panel.current?.querySelector<HTMLElement>(REACHABLE);
      // A menu that starts out hidden can't take focus until it has been drawn, so keep trying for a moment.
      let tries = 12;
      const enter = () => {
        first?.focus({ preventScroll: true });
        if (first && document.activeElement !== first && tries--) frame = requestAnimationFrame(enter);
      };
      enter();
    }
    const keys = (e: KeyboardEvent) => {
      if (contained && !root.current?.contains(document.activeElement)) return;
      if (e.key === "Escape") change(false);
      if (e.key !== "Tab" || contained) return;
      e.preventDefault();
      const all = [button.current!, ...panel.current!.querySelectorAll<HTMLElement>(REACHABLE)].filter((el) => el.tabIndex >= 0);
      const here = all.indexOf(document.activeElement as HTMLElement);
      all[(here + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    };
    document.addEventListener("keydown", keys);
    const page = document.documentElement.style;
    const before = page.overflow;
    if (!contained) page.overflow = "hidden";
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", keys);
      if (!contained) page.overflow = before;
    };
  }, [open, contained, change]);

  return { open, change, root, button, panel };
}
