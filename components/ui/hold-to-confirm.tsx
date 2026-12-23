"use client";
/**
 * HoldToConfirm: a button you hold down. A ring races around its edge while it sinks and trembles,
 * and when the ring closes it bursts. Let go early and the ring drains away.
 *
 * Use when: an action can't be undone or costs money, like deleting, paying or publishing, and a
 * second dialog would be too much.
 *
 * Usage:
 * ```tsx
 * <HoldToConfirm onConfirm={remove} tone="danger" done="Deleted">Hold to delete</HoldToConfirm>
 * ```
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";

const tones = {
  primary: { button: "bg-primary text-primary-foreground", ring: "text-accent", spark: "bg-accent" },
  accent: { button: "bg-accent text-accent-foreground", ring: "text-foreground", spark: "bg-accent" },
  danger: { button: "bg-surface text-danger", ring: "text-danger", spark: "bg-danger" },
};

export type HoldToConfirmProps = {
  /** What the button says. Start it with "Hold to". */
  children: React.ReactNode;
  onConfirm?: () => void;
  /** Milliseconds to hold. */
  duration?: number;
  /** Shown after it is confirmed. */
  done?: string;
  /** Milliseconds before it can be used again. 0 keeps it confirmed. */
  resetAfter?: number;
  /** @default "primary" */
  tone?: keyof typeof tones;
  disabled?: boolean;
  className?: string;
};

const SPARKS = 22;

export function HoldToConfirm({ children, onConfirm, duration = 1200, done = "Done", resetAfter = 2400, tone = "primary", disabled, className }: HoldToConfirmProps) {
  const [state, setState] = React.useState<"idle" | "armed" | "done">("idle");
  const button = React.useRef<HTMLButtonElement>(null);
  const face = React.useRef<HTMLSpanElement>(null);
  const ring = React.useRef<SVGRectElement>(null);
  const sparks = React.useRef<HTMLSpanElement>(null);
  const wave = React.useRef<HTMLSpanElement>(null);
  const hold = React.useRef({ on: false, progress: 0, frame: 0, last: 0, touched: false });
  const look = tones[tone];

  React.useEffect(() => {
    const now = hold.current;
    return () => cancelAnimationFrame(now.frame);
  }, []);
  React.useEffect(() => {
    if (state === "idle") return;
    const wait = state === "armed" ? 4000 : resetAfter;
    if (!wait) return;
    const timer = setTimeout(() => {
      hold.current.progress = 0;
      if (ring.current) ring.current.style.strokeDashoffset = "1";
      setState("idle");
    }, wait);
    return () => clearTimeout(timer);
  }, [state, resetAfter]);

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const burst = () => {
    const el = button.current;
    if (!el || calm()) return;
    const [width, height] = [el.offsetWidth, el.offsetHeight];
    // The ring breaks into pieces that fly outwards from where they were on the edge.
    [...(sparks.current?.children ?? [])].forEach((spark, i) => {
      const along = (i / SPARKS) * Math.PI * 2;
      const [x, y] = [(Math.cos(along) * width) / 2, (Math.sin(along) * height) / 2];
      const far = 34 + ((i * 37) % 30);
      const turn = `rotate(${along + Math.PI / 2}rad)`;
      spark.animate(
        [
          { transform: `translate(${x}px, ${y}px) ${turn} scaleX(1)`, opacity: 1 },
          { transform: `translate(${x + Math.cos(along) * far}px, ${y + Math.sin(along) * far}px) ${turn} scaleX(0.1)`, opacity: 0 },
        ],
        { duration: 520 + ((i * 53) % 260), easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
      );
    });
    wave.current?.animate(
      [
        { opacity: 0.7, inset: "0px" },
        { opacity: 0, inset: "-26px" },
      ],
      { duration: 560, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
    );
    face.current?.animate([{ transform: "scale(0.9)" }, { transform: "scale(1.09)", offset: 0.3 }, { transform: "scale(0.98)", offset: 0.6 }, { transform: "scale(1)" }], {
      duration: 480,
      easing: "ease-out",
    });
  };

  const confirm = () => {
    if (face.current) face.current.style.transform = "";
    if (ring.current) ring.current.style.strokeDashoffset = "0";
    hold.current.on = false;
    setState("done");
    burst();
    navigator.vibrate?.(18);
    onConfirm?.();
  };

  const tick = (time: number) => {
    const now = hold.current;
    const dt = now.last ? time - now.last : 16;
    now.last = time;
    // It drains four times faster than it fills.
    now.progress = clamp(now.progress + (now.on ? dt / duration : (-dt / duration) * 4));
    const { progress } = now;
    if (ring.current && button.current) {
      const round = parseFloat(getComputedStyle(button.current).borderTopLeftRadius) || 0;
      ring.current.setAttribute("rx", String(Math.max(0, Math.min(round, button.current.offsetHeight / 2) - 1.5)));
      ring.current.style.strokeDashoffset = String(1 - progress);
    }
    if (face.current && !calm()) {
      const shake = progress ** 3 * 1.6;
      face.current.style.transform = `translate(${Math.sin(time / 11) * shake}px, ${Math.cos(time / 9) * shake * 0.6}px) scale(${1 - progress * 0.07})`;
    }
    now.frame = 0;
    if (progress === 1) return confirm();
    if (now.on || progress > 0) now.frame = requestAnimationFrame(tick);
    else now.last = 0;
  };

  const press = () => {
    const now = hold.current;
    if (disabled || state === "done") return;
    now.on = now.touched = true;
    if (!now.frame) {
      now.last = 0;
      now.frame = requestAnimationFrame(tick);
    }
  };
  const release = () => {
    hold.current.on = false;
  };

  return (
    <button
      ref={button}
      type="button"
      disabled={disabled}
      aria-disabled={state === "done" || undefined}
      onPointerDown={(e) => {
        if (e.button === 0) press();
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) press();
      }}
      onKeyUp={release}
      onClick={() => {
        // Screen readers and voice control click without pressing, so they confirm with a second click.
        const now = hold.current;
        if (now.touched) now.touched = false;
        else if (state === "armed") confirm();
        else if (state === "idle") setState("armed");
      }}
      className={cn(
        "relative inline-flex h-13 shrink-0 touch-none rounded-control text-[15px] font-medium select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      <span ref={wave} aria-hidden className={cn("pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-current opacity-0", look.ring)} />
      <span
        ref={face}
        className={cn(
          "relative flex size-full items-center justify-center rounded-[inherit] px-8 shadow-[inset_0_1px_0_rgb(255_255_255/0.2),inset_0_-2px_0_rgb(0_0_0/0.15),0_0_0_1px_var(--border),0_8px_18px_-10px_rgb(0_0_0/0.5)]",
          look.button,
        )}
      >
        <svg aria-hidden className={cn("pointer-events-none absolute inset-0 size-full overflow-visible", look.ring)} fill="none">
          <rect
            ref={ring}
            x="1.5"
            y="1.5"
            pathLength={1}
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="1 1.1"
            style={{ width: "calc(100% - 3px)", height: "calc(100% - 3px)", strokeDashoffset: 1 }}
          />
        </svg>
        {/* All three labels hold their space, so the button never changes width. */}
        <span className="grid place-items-center">
          {[
            { key: "idle", text: children },
            { key: "armed", text: "Press again to confirm" },
            { key: "done", text: done },
          ].map((label) => (
            <span
              key={label.key}
              aria-hidden={state !== label.key || undefined}
              className={cn(
                "col-start-1 row-start-1 flex items-center gap-2 whitespace-nowrap transition-[opacity,translate] duration-200 motion-reduce:transition-none [&_svg]:size-4",
                state !== label.key && (label.key === "idle" ? "-translate-y-2 opacity-0" : "translate-y-2 opacity-0"),
              )}
            >
              {label.key === "done" && <Check aria-hidden strokeWidth={2.75} />}
              {label.text}
            </span>
          ))}
        </span>
      </span>
      <span ref={sparks} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
        {Array.from({ length: SPARKS }, (_, i) => (
          <span key={i} className={cn("absolute -mt-[1.5px] -ml-2 h-[3px] w-4 rounded-full opacity-0", look.spark)} />
        ))}
      </span>
      <span role="status" className="sr-only">
        {state === "done" ? done : ""}
      </span>
    </button>
  );
}
