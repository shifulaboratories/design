"use client";
/**
 * MorphingDialog: a button that grows into a window. The button itself swells, tips towards you and
 * opens up into the dialog, then pours back into place when you close it.
 *
 * Use when: a small action opens a short task, like feedback, a new item, sharing or a quick form.
 *
 * Usage:
 * ```tsx
 * <MorphingDialog trigger="Give feedback" title="What could be better?">
 *   {(close) => <FeedbackForm onSent={close} />}
 * </MorphingDialog>
 * ```
 */
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";
import { useModal } from "@/components/ui/dialog";

export type MorphingDialogProps = {
  /** What the button says. Text, or an icon and text. */
  trigger: React.ReactNode;
  title: string;
  description?: string;
  /** The window's body. Pass a function to get `close`. */
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Fill the nearest `relative` parent instead of the window, for previews and docs. */
  contained?: boolean;
  /** Added to the button. */
  className?: string;
  /** Added to the window, for example to change its width. */
  panelClassName?: string;
};

type Start = { x: number; y: number; width: number; height: number; round: number };

export function MorphingDialog({ trigger, title, description, children, open, onOpenChange, contained = false, className, panelClassName }: MorphingDialogProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(false);
  const isOpen = open ?? inner;
  // Stays rendered after closing until the window has shrunk back into the button.
  const [shown, setShown] = React.useState(isOpen);
  if (isOpen && !shown) setShown(true);

  const button = React.useRef<HTMLButtonElement>(null);
  const mover = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const skin = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const veil = React.useRef<HTMLDivElement>(null);
  const start = React.useRef<Start | null>(null);

  const set = React.useCallback(
    (next: boolean) => {
      setInner(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const close = React.useCallback(() => set(false), [set]);
  const { onKeyDown } = useModal({ open: isOpen, onClose: close, panelRef: panel, returnFocusRef: button, contained });

  // Three springs: the window travels first, opens up a beat later, and the text follows.
  const spring = useSpring(
    { move: isOpen ? 1 : 0, size: isOpen ? 1 : 0, text: isOpen ? 1 : 0 },
    ({ move, size, text }, speed) => {
      const from = start.current;
      const box = panel.current;
      if (!box || !mover.current || !skin.current || !content.current || !veil.current) return;
      veil.current.style.opacity = String(clamp(size));
      content.current.style.opacity = String(clamp(text * 1.4 - 0.4));
      content.current.style.transform = `translateY(${(1 - text) * 18}px)`;
      skin.current.style.opacity = String(clamp(1 - size * 1.9));
      const still = size === 1 && move === 1;
      if (!from || still) {
        mover.current.style.transform = box.style.clipPath = box.style.transform = "";
      } else {
        const [width, height] = [box.offsetWidth, box.offsetHeight];
        const across = clamp(lerp(from.width, width, size), 0, width);
        const down = clamp(lerp(from.height, height, size), 0, height);
        const round = lerp(Math.min(from.round, from.height / 2), parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0, clamp(size));
        mover.current.style.transform = `translate(${from.x * (1 - move)}px, ${from.y * (1 - move)}px)`;
        box.style.clipPath = `inset(${(height - down) / 2}px ${(width - across) / 2}px round ${round}px)`;
        // It can't open past its own edges, so the overshoot swells the whole window instead.
        box.style.transform = `perspective(1100px) rotateX(${clamp(speed.move * -1.6, -14, 14)}deg) scale(${1 + Math.max(0, size - 1) * 0.7})`;
      }
      if (!isOpen && size < 0.004) setShown(false);
    },
    {
      perValue: isOpen
        ? { move: { stiffness: 210, damping: 21 }, size: { stiffness: 170, damping: 18 }, text: { stiffness: 90, damping: 18 } }
        : { move: { stiffness: 230, damping: 27 }, size: { stiffness: 320, damping: 34 }, text: { stiffness: 900, damping: 60 } },
    },
  );

  React.useLayoutEffect(() => {
    if (!shown) return;
    const [from, box] = [button.current, panel.current];
    if (from && box && isOpen) {
      // offset sizes ignore a transform that is still running; the button's place is measured fresh.
      const a = from.getBoundingClientRect();
      const frame = veil.current!.getBoundingClientRect();
      start.current = {
        x: a.left + a.width / 2 - (frame.left + frame.width / 2),
        y: a.top + a.height / 2 - (frame.top + frame.height / 2),
        width: a.width,
        height: a.height,
        round: parseFloat(getComputedStyle(from).borderTopLeftRadius) || 0,
      };
    }
    const goal = isOpen ? 1 : 0;
    spring.to({ move: goal, size: goal, text: goal });
  }, [spring, isOpen, shown]);

  const pin = contained ? "absolute" : "fixed";
  const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => set(true)}
        className={cn(
          "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-medium whitespace-nowrap text-primary-foreground transition-transform duration-200 hover:scale-[1.03] active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100 [&_svg]:size-4",
          ring,
          className,
          shown && "opacity-0",
        )}
      >
        {trigger}
      </button>

      {shown && (
        <div className={cn(pin, "inset-0 z-50 grid place-items-center overflow-hidden p-4")} inert={!isOpen}>
          <div ref={veil} aria-hidden onClick={close} className="absolute inset-0 bg-black/45" style={{ opacity: 0 }} />
          {/* The shadow sits out here, because clipping the window would clip its shadow too. */}
          <div ref={mover} className="relative flex max-h-full w-full max-w-md justify-center drop-shadow-[0_24px_40px_rgb(0_0_0/0.35)]">
            <div
              ref={panel}
              role="dialog"
              aria-modal={contained ? undefined : true}
              aria-labelledby={`${id}-title`}
              aria-describedby={description ? `${id}-text` : undefined}
              tabIndex={-1}
              onKeyDown={onKeyDown}
              className={cn(
                "relative max-h-full w-full overflow-y-auto rounded-[calc(var(--radius)*1.4)] p-6 text-foreground outline-none [background:linear-gradient(var(--surface),var(--surface)),var(--background)]",
                panelClassName,
              )}
            >
              <div ref={content}>
                <h2 id={`${id}-title`} className="display pr-10 text-2xl">
                  {title}
                </h2>
                {description && (
                  <p id={`${id}-text`} className="mt-2 text-sm text-muted">
                    {description}
                  </p>
                )}
                <div className="mt-5">{typeof children === "function" ? children(close) : children}</div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={close}
                  className={cn("absolute -top-1 -right-1 grid size-9 place-items-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-foreground", ring)}
                >
                  <X aria-hidden className="size-4" />
                </button>
              </div>
              {/* The button's colour and words, which melt away as it opens. */}
              <div
                ref={skin}
                aria-hidden
                className="pointer-events-none absolute inset-0 grid place-items-center bg-primary text-sm font-medium whitespace-nowrap text-primary-foreground"
              >
                <span className="inline-flex items-center gap-2 [&_svg]:size-4">{trigger}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
