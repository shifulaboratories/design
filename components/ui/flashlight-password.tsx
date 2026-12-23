"use client";
/**
 * FlashlightPassword: a password field with an eye that shines. Open the eye and the field goes dark
 * while a beam shows what you typed. Point at the text and the beam narrows to follow, so only a few
 * letters show at a time.
 *
 * Use when: a sign-in or sign-up form needs a password field with a show button people will remember.
 *
 * Usage:
 * ```tsx
 * <FlashlightPassword label="Password" name="password" autoComplete="new-password" onValueChange={setPassword} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

/** Width of the eye button, and the space before the text. */
const EYE = 60;
const START = 18;
const SPOT = 46;

export interface FlashlightPasswordProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "size"> {
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Small text under the field, like the rules for a password. */
  hint?: React.ReactNode;
}

export function FlashlightPassword({ label, value, defaultValue = "", onValueChange, hint, className, disabled, autoComplete = "current-password", ...props }: FlashlightPasswordProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultValue);
  const text = value ?? inner;
  const [on, setOn] = React.useState(false);

  const field = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const beam = React.useRef<HTMLDivElement>(null);
  const spot = React.useRef<HTMLDivElement>(null);
  const glow = React.useRef<HTMLDivElement>(null);
  const iris = React.useRef<SVGGElement>(null);
  const words = React.useRef<HTMLSpanElement>(null);
  const dots = React.useRef<HTMLSpanElement>(null);
  const shade = React.useRef<HTMLSpanElement>(null);
  const aimed = React.useRef(false);

  // The light is a wedge from the eye to a spot. `x` is the middle of the spot, `reach` half its width and `open` how far it has got.
  const spring = useSpring(
    { x: 0, reach: 0, open: 0, look: 0 },
    (now) => {
      const box = field.current;
      if (!box || !beam.current || !glow.current || !iris.current) return;
      const [w, h] = [box.clientWidth, box.clientHeight];
      const from = w - EYE / 2;
      const open = clamp(now.open);
      const x = from + (now.x - from) * open;
      // A wide spot is also a tall one, so it lights the corners of a long password.
      const tall = (h * 0.56 + Math.max(0, now.reach - SPOT) * 0.5) * open;
      const reach = Math.max(1, now.reach * open);
      const m = h / 2;
      beam.current.style.clipPath = `path("M${from} ${m - 3}L${x.toFixed(1)} ${(m - tall).toFixed(1)}A${reach.toFixed(1)} ${Math.max(tall, 1).toFixed(1)} 0 0 0 ${x.toFixed(1)} ${(m + tall).toFixed(1)}L${from} ${m + 3}Z")`;
      spot.current!.style.clipPath = `ellipse(${reach.toFixed(1)}px ${tall.toFixed(1)}px at ${x.toFixed(1)}px 50%)`;
      glow.current.style.opacity = String(open);
      glow.current.style.transform = `translateX(${(x - w / 2).toFixed(1)}px)`;
      iris.current.style.transform = `translateX(${(-now.look * 4.2).toFixed(2)}px)`;
    },
    { stiffness: 260, damping: 26, perValue: { open: { stiffness: 150, damping: 20 } } },
  );

  /** Lights everything typed so far, for when nobody is pointing. */
  const flood = React.useCallback(() => {
    const w = field.current?.clientWidth ?? 0;
    const length = Math.min((words.current?.offsetWidth ?? 0) || w, w - EYE - START);
    spring.to({ x: START + length / 2, reach: Math.max(SPOT, length / 2 + 30), look: 0.8 });
  }, [spring]);

  const line = React.useCallback(() => {
    const by = `translateX(${-(input.current?.scrollLeft ?? 0)}px)`;
    for (const row of [words, dots, shade]) if (row.current) row.current.style.transform = by;
  }, []);

  React.useEffect(() => {
    spring.to({ open: on ? 1 : 0 });
    if (!aimed.current) flood();
    line();
  }, [on, text, spring, flood, line]);
  React.useEffect(() => {
    const sized = new ResizeObserver(() => !aimed.current && flood());
    sized.observe(field.current!);
    return () => sized.disconnect();
  }, [flood]);

  const type = "font-mono text-base tracking-[0.06em] whitespace-pre";
  return (
    <div className={cn("w-full text-foreground", disabled && "opacity-50", className)}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div
        ref={field}
        onPointerMove={(e) => {
          if (!on) return;
          const box = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - box.left;
          aimed.current = x < box.width - EYE;
          if (!aimed.current) return flood();
          spring.to({ x, reach: SPOT, look: clamp((box.width - x) / box.width, 0.2, 1) });
        }}
        onPointerLeave={() => {
          aimed.current = false;
          flood();
        }}
        className={cn(
          "relative isolate h-15 overflow-hidden rounded-[min(var(--control-radius),20px)] border transition-[background-color,border-color,box-shadow] duration-300 motion-reduce:transition-none",
          "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent",
          on ? "border-[#2c2932] bg-[#131217] shadow-[inset_0_2px_12px_rgb(0_0_0/0.8)]" : "border-border bg-surface shadow-ui",
        )}
      >
        {/* Light spilling into the dark around the beam. */}
        <div ref={glow} aria-hidden className="pointer-events-none absolute inset-0 opacity-0">
          <div className="absolute inset-y-[-40%] left-1/4 w-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgb(255_205_120/0.35),transparent)]" />
        </div>
        {on && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden" style={{ right: EYE, paddingLeft: START }}>
            <span ref={dots} data-text={"•".repeat(text.length)} className={cn("flex h-full items-center text-white/55 before:content-[attr(data-text)]", type)} />
          </span>
        )}
        {/* The beam only shows dots. The letters are in the bright spot at its end. */}
        <div ref={beam} aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(270deg,#fff8e4,#e9c98a_38%,#caa25c)]">
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ right: EYE, paddingLeft: START }}>
            <span ref={shade} data-text={"•".repeat(text.length)} className={cn("flex h-full items-center text-[#1c1408]/60 before:content-[attr(data-text)]", type)} />
          </span>
        </div>
        <div ref={spot} aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(270deg,#fffbee,#ffedbd)]">
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ right: EYE, paddingLeft: START }}>
            <span ref={words} data-text={text} className={cn("inline-flex h-full items-center font-semibold text-[#1c1408] before:content-[attr(data-text)]", type)} />
          </span>
        </div>
        <input
          {...props}
          ref={input}
          id={id}
          type={on ? "text" : "password"}
          value={text}
          disabled={disabled}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => {
            props.onChange?.(e);
            setInner(e.target.value);
            onValueChange?.(e.target.value);
          }}
          onScroll={line}
          className={cn("absolute inset-y-0 left-0 bg-transparent outline-none placeholder:text-muted", type, on && "text-transparent caret-[#ffcf7a] selection:bg-[#ffcf7a]/30 selection:text-transparent")}
          style={{ width: `calc(100% - ${EYE}px)`, paddingLeft: START }}
        />
        <button
          type="button"
          aria-pressed={on}
          aria-label="Show password"
          aria-controls={id}
          disabled={disabled}
          onClick={() => setOn(!on)}
          className={cn(
            "absolute inset-y-0 right-0 grid cursor-pointer place-items-center rounded-r-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed",
            on ? "text-[#fff4d8]" : "text-muted hover:text-foreground",
          )}
          style={{ width: EYE }}
        >
          <svg aria-hidden viewBox="-20 -14 40 28" className="w-9 overflow-visible" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <defs>
              <clipPath id={`${id}-lids`}>
                <path d="M-16 0Q0 -17 16 0Q0 17 -16 0Z" />
              </clipPath>
            </defs>
            {/* Open eye, squeezed flat while closed. */}
            <g className={cn("transition-transform duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none", !on && "scale-y-0")}>
              <path d="M-16 0Q0 -17 16 0Q0 17 -16 0Z" fill={on ? "#fffaf0" : "none"} />
              <g clipPath={`url(#${id}-lids)`}>
                <g ref={iris}>
                  <circle r="6.6" fill="#f0a63a" stroke="none" />
                  <circle r="3.4" fill="#fff" stroke="none" />
                </g>
              </g>
            </g>
            {/* Closed: one lid and its lashes. */}
            <g className={cn("transition-opacity duration-150 motion-reduce:transition-none", on && "opacity-0")}>
              <path d="M-16 0Q0 13 16 0M-11 5.6L-13.6 9.4M-4 8.2L-5 12.6M4 8.2L5 12.6M11 5.6L13.6 9.4" />
            </g>
          </svg>
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
