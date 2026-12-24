"use client";
/**
 * ExpandingCard: a card that grows into a full page and folds back to where it came from. The
 * picture and title travel with it, so people never lose their place.
 *
 * Use when: a grid of projects, articles or products opens into detail without a page load.
 *
 * Usage:
 * ```tsx
 * <ExpandingCard
 *   title="Harbor House"
 *   subtitle="Residential · 2026"
 *   media={<img src="/harbor.jpg" alt="" className="size-full object-cover" />}
 * >
 *   <p>Everything about the project.</p>
 * </ExpandingCard>
 * ```
 */
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";
import { useModal } from "@/components/ui/dialog";

export type ExpandingCardProps = {
  title: string;
  /** One short line under the title. */
  subtitle?: string;
  /** Picture or artwork. It should fill its box: use `size-full object-cover`. */
  media: React.ReactNode;
  /** The full page, under the picture and title. */
  children: React.ReactNode;
  onOpenChange?: (open: boolean) => void;
  /** Milliseconds for the card to open. It closes a little faster. */
  duration?: number;
  /** Fill the nearest `relative` parent instead of the window, for previews and docs. */
  contained?: boolean;
  className?: string;
};

const EASE = "cubic-bezier(0.3, 0.9, 0.25, 1)";
/** EASE mirrored, so it still starts fast when the animation plays backwards. */
const EASE_BACK = "cubic-bezier(0.75, 0, 0.7, 0.1)";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ExpandingCard({ title, subtitle, media, children, onOpenChange, duration = 620, contained = false, className }: ExpandingCardProps) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = React.useState<"closed" | "open" | "closing">("closed");
  const card = React.useRef<HTMLElement>(null);
  const cardMedia = React.useRef<HTMLDivElement>(null);
  const cardTitle = React.useRef<HTMLSpanElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const panelMedia = React.useRef<HTMLDivElement>(null);
  const panelTitle = React.useRef<HTMLHeadingElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const veil = React.useRef<HTMLDivElement>(null);
  const live = React.useRef<Animation[]>([]);
  const id = React.useId();

  const close = React.useCallback(() => {
    setPhase((p) => (p === "open" ? "closing" : p));
    onOpenChange?.(false);
  }, [onOpenChange]);
  const { onKeyDown } = useModal({ open: phase === "open", onClose: close, panelRef: panel, returnFocusRef: trigger, contained });

  React.useLayoutEffect(() => {
    if (phase === "closed") return;
    const closing = phase === "closing";
    let stale = false;
    const settle = () => {
      const [first] = live.current;
      first.finished.then(
        () => {
          if (stale) return;
          // Back to plain styles, so the open page can resize and scroll freely.
          if (!closing) live.current.forEach((r) => r.cancel());
          else setPhase("closed");
        },
        () => {},
      );
      return () => {
        stale = true;
      };
    };
    // Closed halfway through opening: turn around from where it is.
    if (closing && live.current[0]?.playState === "running") {
      live.current.forEach((r) => r.reverse());
      return settle();
    }
    live.current.forEach((r) => r.cancel());
    const els = [card, cardMedia, cardTitle, panel, panelMedia, panelTitle, body, veil].map((r) => r.current);
    if (els.some((el) => !el)) return;
    const [from, fromMedia, fromTitle, to, toMedia, toTitle, text, dim] = els as HTMLElement[];

    const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
    const [ma, mb] = [fromMedia.getBoundingClientRect(), toMedia.getBoundingClientRect()];
    const [ta, tb] = [fromTitle.getBoundingClientRect(), toTitle.getBoundingClientRect()];
    const round = getComputedStyle(from).borderTopLeftRadius;
    const grow = Math.max(ma.width / mb.width, ma.height / mb.height);
    const center = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2];
    const [[max, may], [mbx, mby]] = [center(ma), center(mb)];
    const typeScale = parseFloat(getComputedStyle(fromTitle).fontSize) / parseFloat(getComputedStyle(toTitle).fontSize);
    // The whole sheet tips toward you as it leaves the grid, hinged on the card.
    to.style.transformOrigin = `${a.left + a.width / 2 - b.left}px ${a.top + a.height / 2 - b.top}px`;

    const timing: KeyframeAnimationOptions = {
      duration: reduced ? 1 : closing ? duration * 0.75 : duration,
      easing: closing ? EASE_BACK : EASE,
      fill: "both",
      direction: closing ? "reverse" : "normal",
    };
    live.current = [
      to.animate(
        [
          { clipPath: `inset(${a.top - b.top}px ${b.right - a.right}px ${b.bottom - a.bottom}px ${a.left - b.left}px round ${round})` },
          { clipPath: "inset(0px 0px 0px 0px round 0px)" },
        ],
        timing,
      ),
      to.animate(
        [
          { transform: "perspective(1400px) rotateX(0deg)" },
          { transform: "perspective(1400px) rotateX(-7deg) translateZ(30px)", offset: 0.3 },
          { transform: "perspective(1400px) rotateX(0deg)" },
        ],
        { ...timing, easing: "ease-out" },
      ),
      toMedia.animate([{ transform: `translate(${max - mbx}px, ${may - mby}px) scale(${grow})` }, { transform: "none" }], timing),
      toTitle.animate(
        [{ transform: `translate(${ta.left - tb.left}px, ${ta.top - tb.top}px) scale(${typeScale})` }, { transform: "none" }],
        timing,
      ),
      text.animate(
        [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 0, transform: "translateY(28px)", offset: 0.35 }, { opacity: 1, transform: "none" }],
        timing,
      ),
      dim.animate([{ opacity: 0 }, { opacity: 1 }], timing),
    ];
    return settle();
  }, [phase, duration, reduced]);

  React.useEffect(() => () => live.current.forEach((r) => r.cancel()), []);

  const shown = phase !== "closed";
  const pin = contained ? "absolute" : "fixed";

  return (
    <>
      <article
        ref={card}
        className={cn(
          "group relative isolate flex flex-col overflow-hidden rounded-ui border border-border bg-surface shadow-ui transition-[translate,border-color] duration-300 hover:-translate-y-1 hover:border-muted/60 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
          shown && "opacity-0",
          className,
        )}
      >
        <div className="aspect-[4/3] min-h-0 flex-1 overflow-hidden">
          <div ref={cardMedia} className="size-full">
            <div aria-hidden className="size-full transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
              {media}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-1 p-(--space-card)">
          <h3 className="text-base font-semibold text-foreground">
            <button
              ref={trigger}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={phase === "open"}
              onClick={() => {
                setPhase("open");
                onOpenChange?.(true);
              }}
              className="text-left outline-none after:absolute after:inset-0 after:rounded-ui after:content-[''] focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-accent"
            >
              <span ref={cardTitle} className="inline-block">
                {title}
              </span>
            </button>
          </h3>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </article>

      {shown && (
        <>
          <div ref={veil} aria-hidden className={cn(pin, "inset-0 z-40 bg-black/40")} />
          <div
            ref={panel}
            role="dialog"
            aria-modal={contained ? undefined : true}
            aria-labelledby={`${id}-title`}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            className={cn(pin, "@container inset-0 z-50 overflow-x-hidden overflow-y-auto overscroll-contain bg-background text-foreground outline-none")}
          >
            <div ref={panelMedia} aria-hidden className="h-[46%] min-h-48 w-full overflow-hidden">
              {media}
            </div>
            <div className="mx-auto w-full max-w-3xl px-5 py-8 @2xl:py-10">
              <h2 id={`${id}-title`} ref={panelTitle} className="display w-fit origin-top-left text-(length:--type-heading)">
                {title}
              </h2>
              <div ref={body}>
                {subtitle && <p className="mt-3 text-sm text-muted">{subtitle}</p>}
                <div className="mt-6">{children}</div>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className={cn(
                "absolute top-4 right-4 grid size-10 place-items-center rounded-control border border-border bg-background text-foreground shadow-ui transition-colors hover:bg-surface-2",
                focus,
              )}
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        </>
      )}
    </>
  );
}
