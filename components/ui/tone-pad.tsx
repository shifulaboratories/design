"use client";
/**
 * TonePad: set the tone of a text by feel. A field of living squiggles runs from short to long and from formal to friendly. Drag through it and the words rearrange themselves.
 *
 * Use when: a writing tool lets people set tone and length without picking from a menu.
 *
 * Usage:
 * ```tsx
 * <TonePad
 *   versions={[
 *     ["Sure thing!", "Sure thing! I'll have it to you by Friday."],
 *     ["Confirmed.", "Confirmed. You will receive it by Friday."],
 *   ]}
 *   onSteer={({ text }) => setDraft(text)}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, type SceneSetup } from "@/lib/scene";

export type ToneSteer = { /** 0 is left, 1 is right. */ x: number; /** 0 is top, 1 is bottom. */ y: number; text: string };

export type TonePadProps = {
  /** Rows from the top of the pad to the bottom, each from left to right. */
  versions: string[][];
  /** Names for the four edges. */
  edges?: { left: string; right: string; top: string; bottom: string };
  /** Where it starts, from 0 to 1 each way. */
  start?: { x: number; y: number };
  onSteer?: (steer: ToneSteer) => void;
  className?: string;
};

function createField(from: { x: number; y: number }, steer: (x: number, y: number) => void) {
  const goal = { ...from };
  let redraw = () => {};
  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const puck = { ...goal };
    const speed = { x: 0, y: 0 };
    let grip = 0;
    let held = false;
    const events = new AbortController();
    const place = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      steer(clamp((e.clientX - box.left - 34) / (box.width - 68)), clamp((e.clientY - box.top - 34) / (box.height - 68)));
    };
    const on = <K extends "pointerdown" | "pointermove" | "pointerup" | "pointercancel">(type: K, fn: (e: PointerEvent) => void) =>
      root.addEventListener(type, fn, { signal: events.signal });
    on("pointerdown", (e) => {
      if (e.button !== 0 || (e.target as Element).closest("button")) return;
      held = true;
      root.setPointerCapture(e.pointerId);
      place(e);
    });
    on("pointermove", (e) => held && place(e));
    on("pointerup", () => (held = false));
    on("pointercancel", () => (held = false));

    /** One line of handwriting: longer to the right, wavier towards the top. */
    const squiggle = (x: number, y: number, u: number, v: number, size: number, t: number) => {
      const long = lerp(5, 30, u) * size, high = (1 - v) ** 1.3 * 6.2 * size, turns = lerp(1, 3.4, u);
      ctx.beginPath();
      for (let k = 0; k <= 18; k++) {
        const s = k / 18;
        const px = x + (s - 0.5) * long, py = y + Math.sin(s * turns * Math.PI * 2 + t) * high * Math.sin(s * Math.PI) ** 0.5;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
    };
    return {
      draw(f) {
        begin2d(ctx, f);
        const { width: w, height: h, colors } = f;
        if (f.still) Object.assign(puck, goal);
        else
          for (const k of ["x", "y"] as const) {
            speed[k] += ((goal[k] - puck[k]) * 170 - speed[k] * 17) * f.dt;
            puck[k] += speed[k] * f.dt;
          }
        grip = f.still ? 0 : damp(grip, held ? 1 : 0, 10, f.dt);
        const inX = (u: number) => 34 + u * (w - 68), inY = (v: number) => 34 + v * (h - 68);
        const cx = inX(puck.x), cy = inY(puck.y);
        const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
        wash.addColorStop(0, alpha(colors.accent, 0.17));
        wash.addColorStop(1, alpha(colors.accent, 0));
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, w, h);

        const cols = Math.max(7, Math.round((w - 40) / 37)), rows = Math.max(6, Math.round((h - 40) / 24));
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const u = c / (cols - 1), v = r / (rows - 1);
            let x = 24 + u * (w - 48), y = 22 + v * (h - 44);
            const dx = x - cx, dy = y - cy, far = Math.hypot(dx, dy) || 1;
            // The puck pushes its neighbours aside like a stone in sand, and drags them as it moves.
            const push = 46 * Math.exp(-((far / 62) ** 2));
            const near = Math.exp(-((far / 105) ** 2));
            x += (dx / far) * push + speed.x * near * 9;
            y += (dy / far) * push + speed.y * near * 9;
            ctx.strokeStyle = alpha(mix(colors.foreground, colors.accent, clamp(near * 1.5)), 0.42 + near * 0.55);
            ctx.lineWidth = 1.3 + near * 0.9;
            squiggle(x, y, u, v, 0.92 + near * 0.3, f.time * lerp(3.2, 0.4, v) + c * 0.7 + r * 1.3);
          }

        // The puck shows the voice it is sitting on.
        const size = 31 - grip * 3;
        ctx.save();
        ctx.translate(cx, cy);
        const rush = Math.hypot(speed.x, speed.y);
        ctx.rotate(Math.atan2(speed.y, speed.x));
        ctx.scale(1 + Math.min(0.16, rush * 0.07), 1 - Math.min(0.14, rush * 0.06));
        ctx.rotate(-Math.atan2(speed.y, speed.x));
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, Math.PI * 2);
        ctx.shadowColor = alpha(colors.accent, 0.5);
        ctx.shadowBlur = (18 + grip * 14) * f.dpr;
        ctx.fillStyle = colors.surface.css;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2;
        ctx.strokeStyle = colors.accent.css;
        ctx.stroke();
        ctx.lineWidth = 2.6;
        squiggle(0, 0, lerp(0.35, 1, puck.x), puck.y, 1.25, f.time * lerp(4, 0.6, puck.y));
        ctx.restore();
      },
      dispose: () => events.abort(),
    };
  };
  return {
    setup,
    move(x: number, y: number) {
      Object.assign(goal, { x, y });
      redraw();
    },
  };
}

/** Text whose words glide to their new places when it changes, and new ones rise in. */
function MovingWords({ text }: { text: string }) {
  const root = React.useRef<HTMLParagraphElement>(null);
  const seats = React.useRef(new Map<string, { x: number; y: number }>());
  const seen = new Map<string, number>();
  const words = text.split(" ").map((word) => {
    const id = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") || word;
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    return { word, key: `${id}-${n}` };
  });
  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const next = new Map<string, { x: number; y: number }>();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let fresh = 0;
    for (const span of el.querySelectorAll<HTMLElement>("[data-word]")) {
      const seat = { x: span.offsetLeft, y: span.offsetTop };
      const old = seats.current.get(span.dataset.word!);
      next.set(span.dataset.word!, seat);
      if (still || !seats.current.size) continue;
      if (old && (old.x !== seat.x || old.y !== seat.y))
        span.animate([{ transform: `translate(${old.x - seat.x}px, ${old.y - seat.y}px)` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.3,1.25,.4,1)" });
      else if (!old)
        span.animate([{ opacity: 0, transform: "translateY(12px) scale(.9)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 380, delay: 60 + Math.min(fresh++, 14) * 18, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    }
    seats.current = next;
  }, [text]);
  return (
    <p ref={root} aria-live="polite" className="relative [grid-area:1/1]">
      {words.map(({ word, key }) => (
        <React.Fragment key={key}>
          <span data-word={key} className="inline-block">{word}</span>{" "}
        </React.Fragment>
      ))}
    </p>
  );
}

export function TonePad({
  versions,
  edges = { left: "Shorter", right: "Longer", top: "Friendlier", bottom: "More formal" },
  start = { x: 0.5, y: 0.5 },
  onSteer,
  className,
}: TonePadProps) {
  const [at, setAt] = React.useState(start);
  const pick = (x: number, y: number) => {
    const row = versions[Math.round(clamp(y) * (versions.length - 1))];
    return row[Math.round(clamp(x) * (row.length - 1))];
  };
  const text = pick(at.x, at.y);
  const latest = React.useRef<(x: number, y: number) => void>(() => {});
  // eslint-disable-next-line react-hooks/refs -- called from pointer events, not while rendering
  const [field] = React.useState(() => createField(start, (x, y) => latest.current(x, y)));
  const steer = (x: number, y: number) => {
    setAt({ x, y });
    field.move(x, y);
    onSteer?.({ x, y, text: pick(x, y) });
  };
  React.useEffect(() => {
    latest.current = steer;
  });
  const edge = "pointer-events-none absolute rounded-[calc(var(--radius)*0.5)] bg-background px-1.5 py-0.5 text-xs font-medium whitespace-nowrap";

  return (
    <section aria-label="Tone" className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <div className="grid items-center gap-x-10 gap-y-6 @2xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="relative rounded-ui has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent">
          <Scene setup={field.setup} className="aspect-square max-h-88 w-full cursor-grab touch-none border border-border bg-background select-none active:cursor-grabbing">
            <div aria-hidden>
              <span className={cn(edge, "top-2 left-1/2 -translate-x-1/2")}>{edges.top}</span>
              <span className={cn(edge, "bottom-2 left-1/2 -translate-x-1/2")}>{edges.bottom}</span>
              <span className={cn(edge, "top-1/2 left-2 -translate-y-1/2")}>{edges.left}</span>
              <span className={cn(edge, "top-1/2 right-2 -translate-y-1/2")}>{edges.right}</span>
            </div>
          </Scene>
          <input type="range" min={0} max={1} step={0.05} value={at.x} onChange={(e) => steer(Number(e.target.value), at.y)} aria-label={`${edges.left} to ${edges.right.toLowerCase()}`} className="sr-only" />
          <input type="range" min={0} max={1} step={0.05} value={at.y} onChange={(e) => steer(at.x, Number(e.target.value))} aria-label={`${edges.top} to ${edges.bottom.toLowerCase()}`} className="sr-only" />
        </div>
        <div className="grid text-xl leading-relaxed tracking-tight text-pretty @2xl:text-2xl @2xl:leading-relaxed">
          {/* Every version, unseen, so the box is always tall enough and nothing below it jumps. */}
          {versions.flat().map((v, i) => (
            <p key={i} aria-hidden className="invisible [grid-area:1/1]">{v}</p>
          ))}
          <MovingWords text={text} />
        </div>
      </div>
    </section>
  );
}
