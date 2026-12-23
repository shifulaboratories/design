"use client";
/**
 * PadlockCode: a one-time code field that is a combination padlock. Each digit rolls its own wheel
 * into place. The right code springs the shackle open; a wrong one rattles the lock and spins the
 * wheels back to blank.
 *
 * Use when: someone types a short code, like two-step sign-in, an email check, a gift card or an invite.
 *
 * Usage:
 * ```tsx
 * <PadlockCode label="Sign-in code" onComplete={async (code) => (await verify(code)).ok} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useSpring } from "@/lib/spring";

/** Each wheel has a blank and ten digits, spaced evenly round it. */
const FACES = ["", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const TURN = 360 / FACES.length;
const FACE = 38;
const RADIUS = FACE / 2 / Math.tan((TURN / 2) * (Math.PI / 180));

const METAL = "linear-gradient(90deg,#6d6f7b,#f4f5f8 22%,#b4b6c1 45%,#8b8d99 62%,#dfe0e6 84%,#5f616c)";

export type PadlockCodeProps = {
  label: string;
  /** Number of digits. 4 to 8 fit well. */
  length?: number;
  /** Checks the finished code. Return true to open the lock, or false to have them try again. */
  onComplete?: (code: string) => boolean | Promise<boolean>;
  onValueChange?: (code: string) => void;
  /** Shown under the lock until there is something else to say. */
  hint?: React.ReactNode;
  errorText?: string;
  doneText?: string;
  /** Field name, to send the code with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function PadlockCode({
  label,
  length = 6,
  onComplete,
  onValueChange,
  hint,
  errorText = "That code didn't match. Try again.",
  doneText = "Unlocked",
  name,
  disabled,
  className,
}: PadlockCodeProps) {
  const id = React.useId();
  const [code, setCode] = React.useState("");
  const [state, setState] = React.useState<"typing" | "checking" | "wrong" | "open">("typing");
  const lock = React.useRef<HTMLDivElement>(null);
  const shackle = React.useRef<HTMLDivElement>(null);
  const timers = React.useRef<number[]>([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const refuse = () => {
    setState("wrong");
    navigator.vibrate?.([20, 40, 20]);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lock.current?.animate(
        [0, -9, 8, -6, 5, -2, 0].map((x) => ({ transform: `translateX(${x}px) rotate(${x * 0.28}deg)` })),
        { duration: 440, easing: "ease-out" },
      );
      // Someone tugging at it.
      shackle.current?.animate([0, -7, 0, -6, 0, -3, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: 440, easing: "ease-in-out" });
    }
    later(() => setCode(""), 380);
  };

  const change = async (raw: string) => {
    if (state === "checking" || state === "open") return;
    const next = raw.replace(/\D/g, "").slice(0, length);
    if (next === code) return;
    setCode(next);
    setState("typing");
    onValueChange?.(next);
    if (next.length < length || !onComplete) return;
    setState("checking");
    // Let the last wheel click home before the answer.
    const [ok] = await Promise.all([Promise.resolve(onComplete(next)).catch(() => false), new Promise((done) => later(() => done(null), 620))]);
    if (ok) setState("open");
    else refuse();
  };

  const open = state === "open";
  const message = state === "wrong" ? errorText : open ? doneText : state === "checking" ? "Checking" : hint;
  const active = Math.min(code.length, length - 1);

  return (
    <div className={cn("w-full text-center text-foreground", disabled && "opacity-50", className)}>
      <div ref={lock} className="relative mx-auto mt-36 w-full" style={{ maxWidth: length * 50 + 44 }}>
        {/* The shackle stands behind the body, lifts out and swings open round its left leg. */}
        <div aria-hidden className="absolute inset-x-0 -top-24 flex h-36 justify-center perspective-[700px]">
          <div ref={shackle}>
            <div
              className={cn(
                "relative h-36 w-44 origin-[12px_50%] transition-transform duration-500 ease-[cubic-bezier(0.3,1.9,0.5,1)] transform-3d motion-reduce:transition-none",
                open && "-translate-y-9 rotate-y-[-32deg]",
              )}
            >
              <svg viewBox="0 0 176 144" className="size-full overflow-visible" fill="none">
                <defs>
                  <linearGradient id={`${id}-steel`} x1="0" x2="1">
                    {[["0", "#62646f"], ["0.05", "#f5f6f9"], ["0.11", "#9b9da9"], ["0.15", "#5d5f6a"], ["0.4", "#d9dae1"], ["0.55", "#fdfdfe"], ["0.7", "#b2b4bf"], ["0.86", "#62646f"], ["0.91", "#f0f1f5"], ["1", "#686a75"]].map(([at, c]) => (
                      <stop key={at} offset={at} stopColor={c} />
                    ))}
                  </linearGradient>
                </defs>
                <path d="M13 144V88C13 40 42 13 88 13S163 40 163 88V144" stroke={`url(#${id}-steel)`} strokeWidth="24" />
                <path d="M20 140V88C20 46 46 20 88 20S156 46 156 88V140" stroke="#000" strokeOpacity="0.16" strokeWidth="4" />
                <path d="M7 140V88C7 38 38 6 88 6S152 22 163 58" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>

        <div className="relative rounded-[22px] bg-accent bg-[linear-gradient(170deg,rgb(255_255_255/0.4),transparent_30%,transparent_62%,rgb(0_0_0/0.34))] p-[18px] shadow-[inset_0_2px_1px_rgb(255_255_255/0.5),inset_0_-4px_3px_rgb(0_0_0/0.3),0_24px_34px_-16px_rgb(0_0_0/0.55)]">
          {/* The steel frame the wheels sit in. */}
          <div className="relative rounded-[12px] p-[5px] shadow-[0_1px_0_rgb(255_255_255/0.4),0_-1px_1px_rgb(0_0_0/0.35)]" style={{ background: METAL }}>
            <div aria-hidden className="flex gap-[3px] overflow-hidden rounded-[8px] bg-black p-[3px]">
              {Array.from({ length }, (_, i) => (
                <Wheel key={i} digit={code[i]} current={i === active && !open} />
              ))}
            </div>
            <input
              id={id}
              name={name}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern={`[0-9]{${length}}`}
              maxLength={length + 6}
              value={code}
              disabled={disabled}
              readOnly={open || state === "checking"}
              aria-invalid={state === "wrong" || undefined}
              aria-describedby={`${id}-note`}
              onChange={(e) => void change(e.target.value)}
              // Typing always goes on from the last wheel, wherever the lock was clicked.
              onSelect={(e) => {
                const end = e.currentTarget.value.length;
                if (e.currentTarget.selectionStart !== end || e.currentTarget.selectionEnd !== end) e.currentTarget.setSelectionRange(end, end);
              }}
              className="peer absolute inset-0 size-full cursor-pointer rounded-[12px] bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none"
            />
            <span aria-hidden className="pointer-events-none absolute -inset-[24px] rounded-[27px] peer-focus-visible:outline-2 peer-focus-visible:outline-accent peer-focus-visible:outline-offset-2" />
          </div>
        </div>
      </div>
      <label htmlFor={id} className="mt-6 inline-block text-sm font-medium">
        {label}
      </label>
      <p id={`${id}-note`} role="status" className={cn("mt-1 min-h-5 text-sm", state === "wrong" ? "text-danger" : open ? "font-medium text-success" : "text-muted")}>
        {message}
      </p>
    </div>
  );
}

function Wheel({ digit, current }: { digit?: string; current: boolean }) {
  const face = digit === undefined ? 0 : Number(digit) + 1;
  const drum = React.useRef<HTMLSpanElement>(null);
  const spring = useSpring(
    { at: face },
    ({ at }) => {
      if (drum.current) drum.current.style.transform = `translateZ(${-RADIUS}px) rotateX(${(at * TURN).toFixed(2)}deg)`;
    },
    { stiffness: 190, damping: 15 },
  );
  const goal = React.useRef(face);
  React.useEffect(() => {
    const now = ((goal.current % FACES.length) + FACES.length) % FACES.length;
    if (now === face) return;
    // Digits always roll upwards into place, and blanks roll back down.
    goal.current += face === 0 ? -now : (face - now + FACES.length) % FACES.length;
    spring.to({ at: goal.current });
  }, [face, spring]);

  return (
    <span className="relative h-16 min-w-0 flex-1 overflow-hidden rounded-[5px] bg-[#1b1b20] perspective-[420px]">
      <span ref={drum} className="absolute inset-x-0 top-1/2 h-0 transform-3d" style={{ transform: `translateZ(${-RADIUS}px) rotateX(${face * TURN}deg)` }}>
        {FACES.map((text, i) => (
          <span
            key={i}
            data-text={text}
            className="absolute inset-x-0 flex items-center justify-center border-y border-black/60 bg-[#24242b] font-mono text-[26px] font-semibold text-white backface-hidden before:content-[attr(data-text)] empty:data-[text='']:before:size-1.5 empty:data-[text='']:before:rounded-full empty:data-[text='']:before:bg-white/35"
            style={{ height: FACE, top: -FACE / 2, transform: `rotateX(${-i * TURN}deg) translateZ(${RADIUS}px)` }}
          />
        ))}
      </span>
      {/* Light across the curve of the wheel, and ridges down its sides for a thumb to grip. */}
      <span className="absolute inset-0 bg-[linear-gradient(rgb(0_0_0/0.85),transparent_32%,rgb(255_255_255/0.16)_44%,transparent_58%,transparent_68%,rgb(0_0_0/0.85))]" />
      <span className="absolute inset-y-0 left-0 w-[3px] bg-[repeating-linear-gradient(#8a8c98_0_1.5px,#2a2a31_1.5px_4px)] opacity-70" />
      <span className="absolute inset-y-0 right-0 w-[3px] bg-[repeating-linear-gradient(#8a8c98_0_1.5px,#2a2a31_1.5px_4px)] opacity-70" />
      <span className={cn("absolute inset-x-[22%] bottom-1.5 h-[3px] rounded-full bg-accent transition-opacity duration-200", current ? "opacity-100" : "opacity-0")} />
    </span>
  );
}
