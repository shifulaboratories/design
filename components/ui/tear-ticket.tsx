"use client";
/**
 * TearTicket: a ticket with a stub you rip off. Pull the stub and the paper threads along the
 * perforation stretch and snap one at a time, from the top down, until it tumbles away.
 *
 * Use when: using something up should feel final and fun, like checking in, redeeming a voucher or
 * claiming a seat.
 *
 * Usage:
 * ```tsx
 * <TearTicket stub={<span>Admit one</span>} label="Tear off the stub to check in" onTear={checkIn}>
 *   <h3>Night Swim, live</h3>
 *   <p>Friday 8 PM, Harbor Hall</p>
 * </TearTicket>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type TearTicketProps = {
  /** The part people keep. */
  children: React.ReactNode;
  /** The part that comes off. It is inside a button, so use spans rather than headings or paragraphs. */
  stub: React.ReactNode;
  /** What tearing it does, read out before the stub's own text. */
  label: string;
  /** Read out once it is off. */
  tornLabel?: string;
  /** Called when the stub comes off. To give it back, change the ticket's `key`. */
  onTear?: () => void;
  className?: string;
  /** Added to the stub, for its colour or width. */
  stubClassName?: string;
};

/** Distance between two holes, in pixels. */
const PITCH = 12;
/** How far a paper thread stretches before it snaps, in pixels. */
const SNAP = 8;
/** The stub rests slightly lifted at the top corner, to invite the pull. In radians. */
const PEEL = 0.022;
/** Once this share of the threads is left, the rest go together. */
const LAST = 0.3;

const holes = (side: "0%" | "100%") => {
  const at = (y: string, size: number) => `radial-gradient(circle ${size}px at ${side} ${y}, transparent 97%, #000)`;
  return {
    maskImage: `${at("50%", 2.6)}, ${at("0", 9)}, ${at("100%", 9)}`,
    maskSize: `100% ${PITCH}px, 100% 100%, 100% 100%`,
    maskRepeat: "repeat-y, no-repeat, no-repeat",
    maskComposite: "intersect",
  } as React.CSSProperties;
};

export function TearTicket({ children, stub, label, tornLabel = "Torn off", onTear, className, stubClassName }: TearTicketProps) {
  const [torn, setTorn] = React.useState(false);
  const keep = React.useRef<HTMLDivElement>(null);
  const piece = React.useRef<HTMLButtonElement>(null);
  const threads = React.useRef<SVGPathElement>(null);
  const state = React.useRef({ left: Infinity, off: false, moved: false, pull: 0 });

  const letGo = (angle: number) => {
    const el = piece.current;
    const now = state.current;
    if (!el || now.off) return;
    now.off = true;
    threads.current?.setAttribute("d", "");
    navigator.vibrate?.(14);
    const finish = () => {
      if (document.activeElement === el) keep.current?.focus({ preventScroll: true });
      setTorn(true);
      onTear?.();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    keep.current?.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-0.8deg)" }, { transform: "rotate(0.45deg)" }, { transform: "rotate(-0.15deg)" }, { transform: "rotate(0deg)" }], 620);
    const turn = (rad: number) => `rotate(${rad}rad)`;
    el.animate(
      [
        { transform: `translate(0px, 0px) ${turn(angle)} rotateY(0deg)`, opacity: 1, easing: "cubic-bezier(0.2, 0.7, 0.5, 1)" },
        { transform: `translate(34px, -26px) ${turn(angle + 0.22)} rotateY(28deg)`, opacity: 1, offset: 0.28, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
        { transform: `translate(92px, 210px) ${turn(angle + 1.15)} rotateY(-65deg)`, opacity: 0 },
      ],
      { duration: 880, fill: "forwards" },
    ).finished.then(finish, () => {});
  };

  const spring = useSpring(
    { angle: PEEL },
    ({ angle }) => {
      const [el, now] = [piece.current, state.current];
      if (!el || now.off) return;
      const height = el.offsetHeight;
      const count = Math.floor(height / PITCH);
      const lean = Math.max(0, angle);
      // It hinges on the bottom of the perforation, so the gap is widest at the top and threads go from there.
      let first = 0;
      while (first < count && (height - first * PITCH) * lean > SNAP) first++;
      if (count - first < now.left) {
        if (now.left !== Infinity) navigator.vibrate?.(3);
        now.left = count - first;
      }
      el.style.transform = `rotate(${lean.toFixed(4)}rad)`;

      let path = "";
      for (let i = Math.max(1, count - now.left); i < count; i++) {
        const y = i * PITCH;
        const up = height - y;
        const [x2, y2] = [Math.sin(lean) * up, height - Math.cos(lean) * up];
        if (x2 < 0.8) continue;
        // Two or three uneven fibres per bridge.
        for (let f = 0; f < 3; f++) {
          const off = (f - 1) * 1.8 + ((i * 7 + f * 5) % 3) * 0.4;
          path += `M -0.6 ${(y + off).toFixed(1)} Q ${(x2 / 2).toFixed(1)} ${((y + y2) / 2 + off + (f - 1)).toFixed(1)} ${(x2 + 0.6).toFixed(1)} ${(y2 + off).toFixed(1)} `;
        }
      }
      threads.current?.setAttribute("d", path);
      if (now.left <= count * LAST) letGo(lean);
    },
    { stiffness: 420, damping: 24 },
  );

  /** Turns a pull, in pixels, into an angle. The more threads hold, the less it gives. */
  const pull = (pixels: number) => {
    const el = piece.current;
    const now = state.current;
    if (!el || now.off) return;
    now.pull = pixels;
    const held = clamp(now.left / Math.floor(el.offsetHeight / PITCH));
    // Torn threads never heal, so it can't close past where they gave way.
    const floor = PEEL + (1 - held) * 0.05;
    spring.to({ angle: Math.max(floor, PEEL + (Math.max(0, pixels) / el.offsetHeight) * (0.26 - held * 0.14)) });
  };

  const down = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || torn) return;
    const el = event.currentTarget;
    const { pointerId, clientX, clientY } = event;
    state.current.moved = false;
    el.setPointerCapture(pointerId);
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const [dx, dy] = [e.clientX - clientX, e.clientY - clientY];
      if (Math.hypot(dx, dy) > 4) state.current.moved = true;
      pull(dx + Math.abs(dy) * 0.45);
    };
    const end = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("lostpointercapture", end);
      if (state.current.moved) pull(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", end);
  };

  const paper = "bg-background [background-image:linear-gradient(var(--surface),var(--surface))]";
  return (
    <div className={cn("@container relative flex w-full max-w-xl text-foreground perspective-[900px] drop-shadow-[0_12px_18px_rgb(0_0_0/0.18)]", className)}>
      <div ref={keep} tabIndex={-1} className={cn("min-w-0 flex-1 rounded-l-ui p-[clamp(1rem,5cqi,1.5rem)] outline-none", paper)} style={holes("100%")}>
        {children}
      </div>
      {/* Zero wide and pinned to the perforation: the line the two halves share. */}
      <div aria-hidden className="pointer-events-none relative z-10 w-0">
        <svg className="absolute top-0 h-full w-px overflow-visible" fill="none">
          <path ref={threads} stroke="color-mix(in oklab, var(--foreground) 45%, var(--background))" strokeWidth="1" strokeLinecap="round" />
        </svg>
      </div>
      <button
        ref={piece}
        type="button"
        disabled={torn}
        onPointerDown={down}
        onPointerEnter={(e) => e.pointerType === "mouse" && !e.buttons && pull(16)}
        onPointerLeave={(e) => !e.buttons && pull(0)}
        onFocus={() => pull(16)}
        onBlur={() => pull(0)}
        onClick={(e) => {
          // A drag ends in a click too. Only a real click or a key press tears it in one go.
          if (e.detail !== 0 && state.current.moved) return;
          pull((piece.current?.offsetHeight ?? 0) * 2.4);
        }}
        className={cn(
          "relative w-[clamp(6.5rem,32cqi,10rem)] shrink-0 origin-bottom-left cursor-grab touch-none rounded-r-ui p-4 text-left select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-6 focus-visible:outline-accent",
          paper,
          stubClassName,
          torn && "invisible",
        )}
        style={holes("0%")}
      >
        <span className="sr-only">{label}</span>
        {stub}
      </button>
      <span role="status" className="sr-only">
        {torn ? tornLabel : ""}
      </span>
    </div>
  );
}
