"use client";
/**
 * ShredButton: a delete button that is a paper shredder. The item above it is pulled in and hangs out
 * underneath in strips. The strips drop one by one while there is still time to undo, and undo pulls
 * them back up and puts the page together again.
 *
 * Use when: deleting something should feel final but forgiving, like a file, draft, message or old card on file.
 *
 * Usage:
 * ```tsx
 * <ShredButton label="Delete contract" onDelete={() => remove(file.id)}>
 *   <FileCard file={file} />
 * </ShredButton>
 * ```
 */
import * as React from "react";
import { Trash2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, createLoop } from "@/lib/motion";

const STRIPS = 17;

type State = "idle" | "cut" | "gone";
type Strip = { y: number; vy: number; x: number; vx: number; turn: number; spin: number; loose: boolean };

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A steady "random" number from 0 to 1 for each strip. */
const vary = (i: number, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export type ShredButtonProps = {
  /** What the button says, like "Delete contract". */
  label: string;
  /** What gets shredded. It is drawn once per strip, so keep it to a small card and leave out ids and form fields. */
  children: React.ReactNode;
  /** Called when the time to undo has run out. Remove the item then, or show the next one. */
  onDelete?: () => void;
  onUndo?: () => void;
  /** Milliseconds to change your mind after the page is through. */
  undoWindow?: number;
  /** Shown once it is really gone. */
  done?: string;
  disabled?: boolean;
  className?: string;
};

export function ShredButton({ label, children, onDelete, onUndo, undoWindow = 5000, done = "Deleted", disabled, className }: ShredButtonProps) {
  const [state, setState] = React.useState<State>("idle");
  const page = React.useRef<HTMLDivElement>(null);
  const bin = React.useRef<HTMLDivElement>(null);
  const head = React.useRef<HTMLSpanElement>(null);
  const call = React.useRef({ onDelete, undoWindow });
  React.useEffect(() => {
    call.current = { onDelete, undoWindow };
  });

  const machine = React.useRef<{ run: () => void; undo: () => void } | null>(null);
  React.useEffect(() => {
    const strips: Strip[] = Array.from({ length: STRIPS }, () => ({ y: 0, vy: 0, x: 0, vx: 0, turn: 0, spin: 0, loose: false }));
    const nodes = [...bin.current!.children] as HTMLElement[];
    // The order they fall in: scattered, but the same every time.
    const order = strips.map((_, i) => i).sort((a, b) => vary(a, 3) - vary(b, 3));
    let mode: "in" | "wait" | "back" | "rest" = "rest";
    let fed = 0;
    let time = 0;
    let waited = 0;
    let timer = 0;

    const draw = (tall: number) => {
      const shake = mode === "in" || mode === "back" ? 1 : 0;
      page.current!.style.transform = `translateY(${fed.toFixed(1)}px) rotate(${(Math.sin(time * 31) * 0.25 * shake).toFixed(3)}deg)`;
      page.current!.style.visibility = fed >= tall ? "hidden" : "visible";
      if (head.current) head.current.style.transform = shake ? `translate(${(Math.sin(time * 97) * 0.7).toFixed(2)}px, ${(Math.cos(time * 83) * 0.5).toFixed(2)}px)` : "";
      const out = clamp(fed / tall);
      strips.forEach((s, i) => {
        const side = (i - (STRIPS - 1) / 2) / STRIPS;
        // Cut paper curls away from its neighbours the longer it gets, and shivers while the blades run.
        const sway = Math.sin(time * (2.2 + vary(i) * 1.6) + i) * (0.7 + shake * 1.2);
        const lean = (side * 13 + (vary(i, 1) - 0.5) * 7) * out + sway * out + s.turn;
        const twist = (vary(i, 2) - 0.5) * 74 * out + sway * 9 * out + s.turn * 4;
        const style = nodes[i].style;
        style.transformOrigin = `50% ${(tall - fed + 1).toFixed(1)}px`;
        style.transform = `perspective(500px) translate(${s.x.toFixed(1)}px, ${(fed - tall + s.y).toFixed(1)}px) rotate(${(-lean).toFixed(2)}deg) rotateY(${twist.toFixed(1)}deg)`;
        style.opacity = String(clamp(1.5 - s.y / (tall * 0.75)));
        style.visibility = fed > 0 && s.y < tall * 1.4 ? "visible" : "hidden";
      });
    };

    const finish = () => {
      mode = "rest";
      setState("gone");
      call.current.onDelete?.();
      // Still here a moment later: whatever it holds now slides in as a fresh page.
      timer = window.setTimeout(() => {
        fed = 0;
        for (const s of strips) Object.assign(s, { y: 0, vy: 0, x: 0, vx: 0, turn: 0, spin: 0, loose: false });
        setState("idle");
        draw(page.current!.offsetHeight);
        if (!calm()) page.current!.animate([{ transform: "translateY(-60%) rotate(-3deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(0.2, 1.3, 0.4, 1)" });
      }, 900);
    };

    const loop = createLoop((dt) => {
      const tall = page.current!.offsetHeight;
      time += dt;
      if (mode === "in") {
        // It bites, then pulls at a steady speed.
        fed = Math.min(tall, fed + dt * tall * (fed < 6 ? 0.25 : 0.72));
        if (fed === tall) mode = "wait";
      } else if (mode === "wait") {
        waited += dt * 1000;
        const due = Math.floor(clamp(waited / call.current.undoWindow) * STRIPS);
        order.forEach((i, at) => {
          if (at >= due || strips[i].loose) return;
          Object.assign(strips[i], { loose: true, vy: 20, vx: (vary(i, 4) - 0.5) * 60, spin: (vary(i, 5) - 0.5) * 90 });
        });
      } else if (mode === "back") {
        // Fallen strips fly home first, then the page is pulled up whole.
        let home = true;
        for (const s of strips) {
          const ease = Math.exp(-dt * 13);
          Object.assign(s, { y: s.y * ease, x: s.x * ease, turn: s.turn * ease, vy: 0, vx: 0, spin: 0, loose: false });
          if (s.y > 2) home = false;
        }
        if (home) fed = Math.max(0, fed - dt * tall * 1.9);
        if (fed === 0) mode = "rest";
      }
      let falling = false;
      for (const s of strips) {
        if (!s.loose || s.y > tall * 1.4) continue;
        falling = true;
        // Paper, so the air catches it.
        s.vy += (760 - s.vy * 2.6) * dt;
        s.vx += (Math.sin(time * 5 + s.spin) * 90 - s.vx * 1.5) * dt;
        s.y += s.vy * dt;
        s.x += s.vx * dt;
        s.turn += s.spin * dt;
      }
      draw(tall);
      if (mode === "wait" && waited >= call.current.undoWindow && !falling) finish();
      return mode !== "rest";
    });

    machine.current = {
      run() {
        clearTimeout(timer);
        waited = 0;
        setState("cut");
        if (calm()) {
          fed = page.current!.offsetHeight;
          mode = "rest";
          draw(fed);
          timer = window.setTimeout(() => {
            for (const n of nodes) n.style.visibility = "hidden";
            finish();
          }, call.current.undoWindow);
          return;
        }
        mode = "in";
        loop.start();
      },
      undo() {
        clearTimeout(timer);
        setState("idle");
        if (calm()) {
          fed = 0;
          draw(page.current!.offsetHeight);
          return;
        }
        mode = "back";
        loop.start();
      },
    };
    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, []);

  const cut = state === "cut";
  return (
    <div className={cn("w-full", className)}>
      {/* The page, going down behind the shredder. */}
      <div className="-mx-3 overflow-x-clip overflow-y-clip px-3 pt-3">
        <div ref={page} className="mx-5" inert={state !== "idle"}>
          {children}
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        aria-disabled={state === "gone" || undefined}
        onClick={() => {
          if (state === "idle") machine.current?.run();
          else if (cut) {
            machine.current?.undo();
            onUndo?.();
          }
        }}
        className="group/shred relative z-10 block w-full cursor-pointer rounded-control select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          ref={head}
          className="relative flex h-16 items-center justify-center gap-2 rounded-[min(var(--control-radius),20px)] bg-primary bg-linear-to-b from-white/14 to-black/18 px-5 pt-1.5 text-sm font-medium text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.28),inset_0_-3px_0_rgb(0_0_0/0.22),0_12px_20px_-8px_rgb(0_0_0/0.45)]"
        >
          {/* The slot, with blades that show on hover. */}
          <span aria-hidden className="absolute inset-x-4 top-1.5 h-1.5 overflow-hidden rounded-full bg-black shadow-[0_1px_0_rgb(255_255_255/0.25)]">
            <span
              className={cn(
                "absolute inset-y-0 -inset-x-4 bg-[repeating-linear-gradient(115deg,#d7d8df_0_2px,#6b6c77_2px_4px,transparent_4px_9px)] opacity-70 transition-transform duration-500 ease-linear motion-reduce:transition-none",
                cut ? "translate-x-3" : "group-hover/shred:translate-x-2",
              )}
            />
          </span>
          {/* Every label holds its space, so the text never jumps sideways. */}
          <span className="grid place-items-center">
            {[
              { key: "idle", icon: <Trash2 aria-hidden />, text: label },
              { key: "cut", icon: <Undo2 aria-hidden />, text: "Undo" },
              { key: "gone", icon: null, text: done },
            ].map((l) => (
              <span
                key={l.key}
                aria-hidden={state !== l.key || undefined}
                className={cn(
                  "col-start-1 row-start-1 flex items-center gap-2 transition-[opacity,translate] duration-200 motion-reduce:transition-none [&_svg]:size-4",
                  state !== l.key && "translate-y-2 opacity-0",
                )}
              >
                {l.icon}
                {l.text}
              </span>
            ))}
          </span>
        </span>
      </button>
      {/* What comes out. It keeps its space, so nothing below moves. */}
      <div aria-hidden inert className="pointer-events-none -mx-3 -mt-2 overflow-clip px-3 pb-10 [mask-image:linear-gradient(#000_70%,transparent)]">
        <div ref={bin} className="mx-5 flex">
          {Array.from({ length: STRIPS }, (_, i) => (
            <div key={i} className="invisible relative min-w-0 flex-1 overflow-hidden after:absolute after:inset-0 after:bg-[linear-gradient(90deg,rgb(0_0_0/0.16),transparent_18%,rgb(255_255_255/0.12)_50%,transparent_72%,rgb(0_0_0/0.13))]">
              <div style={{ width: `${STRIPS * 100}%`, transform: `translateX(${(-i / STRIPS) * 100}%)` }}>{children}</div>
            </div>
          ))}
        </div>
      </div>
      <span role="status" className="sr-only">
        {cut ? `Shredded. Press Undo within ${Math.round(undoWindow / 1000)} seconds to get it back.` : state === "gone" ? done : ""}
      </span>
    </div>
  );
}
