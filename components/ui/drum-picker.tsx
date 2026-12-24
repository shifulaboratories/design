"use client";
/**
 * DrumPicker: values printed on heavy drums that you flick round. They spin with real weight, click
 * into place and are magnified by a glass bar across the middle.
 *
 * Use when: someone picks a time, date, size or amount from a few short lists, especially on a phone.
 *
 * Usage:
 * ```tsx
 * <DrumPicker
 *   label="Reminder time"
 *   columns={[
 *     { label: "Hour", name: "hour", options: hours, loop: true },
 *     { label: "Minute", name: "minute", options: minutes, loop: true },
 *   ]}
 *   defaultValue={["7", "30"]}
 *   onValueChange={setTime}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

/** Height of one value, how far round the drum it sits, and the radius that follows from those. */
const ROW = 42;
const TURN = 21;
const RADIUS = ROW / 2 / Math.tan((TURN / 2) * (Math.PI / 180));
/** Values drawn on each side of the middle one. */
const SIDE = 4;

const wrap = (i: number, n: number) => ((i % n) + n) % n;

export type DrumColumn = {
  /** Accessible name of this drum, like "Hour". */
  label: string;
  options: string[];
  /** Goes round without an end, for hours, minutes and months. */
  loop?: boolean;
  /** Field name, to send this column with a form. */
  name?: string;
  /** Share of the width compared with the others. 1 by default. */
  grow?: number;
};

export type DrumPickerProps = {
  label: string;
  columns: DrumColumn[];
  /** One option per column. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  disabled?: boolean;
  className?: string;
};

export function DrumPicker({ label, columns, value, defaultValue, onValueChange, disabled, className }: DrumPickerProps) {
  const [inner, setInner] = React.useState(() => defaultValue ?? columns.map((c) => c.options[0]));
  const current = value ?? inner;
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("relative isolate w-full max-w-md overflow-hidden rounded-ui border border-border bg-surface text-foreground shadow-ui", disabled && "opacity-50", className)}
    >
      <div className="flex px-3">
        {columns.map((column, i) => (
          <Drum
            key={column.label}
            column={column}
            picked={current[i]}
            disabled={disabled}
            onPick={(option) => {
              const next = columns.map((c, j) => (i === j ? option : (current[j] ?? c.options[0])));
              setInner(next);
              onValueChange?.(next);
            }}
          />
        ))}
      </div>
      {/* The drums fall into shadow above and below. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(0_0_0/0.24),rgb(0_0_0/0.06)_24%,transparent_38%,transparent_62%,rgb(0_0_0/0.06)_76%,rgb(0_0_0/0.24))]" />
      {/* Shine and edges of the glass bar. The magnified text is inside each drum. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-2 top-1/2 h-13 -translate-y-1/2 rounded-[min(var(--control-radius),16px)] bg-[linear-gradient(rgb(255_255_255/0.4),rgb(255_255_255/0.04)_42%,transparent_60%,rgb(255_255_255/0.14))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_16%,transparent),inset_0_1px_1px_rgb(255_255_255/0.7),0_8px_18px_-6px_rgb(0_0_0/0.35)]"
      />
    </div>
  );
}

function Drum({ column, picked, disabled, onPick }: { column: DrumColumn; picked?: string; disabled?: boolean; onPick: (option: string) => void }) {
  const { options, loop, label, name, grow = 1 } = column;
  const count = options.length;
  const index = Math.max(0, options.indexOf(picked ?? ""));
  const [middle, setMiddle] = React.useState(index);
  const el = React.useRef<HTMLDivElement>(null);
  /** Where the drum is heading. On an endless drum this keeps counting past the last option. */
  const goal = React.useRef(index);
  const seen = React.useRef(index);
  const drag = React.useRef<{ id: number; y: number; from: number; at: number; last: number; speed: number; moved: boolean } | null>(null);
  const turning = React.useRef(false);

  const spring = useSpring(
    { pos: index },
    ({ pos }) => {
      el.current?.style.setProperty("--pos", pos.toFixed(3));
      const now = Math.round(pos);
      if (now === seen.current) return;
      seen.current = now;
      if (turning.current) navigator.vibrate?.(2);
      setMiddle(now);
    },
    { stiffness: 130, damping: 19 },
  );

  const go = React.useCallback(
    (to: number) => {
      goal.current = loop ? to : clamp(to, 0, count - 1);
      spring.to({ pos: goal.current });
      const option = options[wrap(goal.current, count)];
      if (option !== picked) onPick(option);
    },
    [loop, count, options, picked, onPick, spring],
  );
  const goRef = React.useRef(go);
  React.useEffect(() => {
    goRef.current = go;
  });

  // The value changed from outside: turn to it, the short way round.
  React.useEffect(() => {
    if (wrap(goal.current, count) === index) return;
    let by = index - wrap(goal.current, count);
    if (loop && Math.abs(by) > count / 2) by -= Math.sign(by) * count;
    goal.current += by;
    spring.to({ pos: goal.current });
  }, [index, count, loop, spring]);

  // The wheel turns a drum only once it is picked, so scrolling the page past it is safe.
  React.useEffect(() => {
    const node = el.current!;
    let sum = 0;
    const wheel = (e: WheelEvent) => {
      if (document.activeElement !== node) return;
      e.preventDefault();
      sum += e.deltaY;
      if (Math.abs(sum) < 30) return;
      goRef.current(goal.current + Math.sign(sum));
      sum = 0;
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);

  const typed = React.useRef({ text: "", at: 0 });
  const release = (e: React.PointerEvent) => {
    const held = drag.current;
    if (held?.id !== e.pointerId) return;
    drag.current = null;
    turning.current = false;
    if (!held.moved) {
      // A tap picks the value under the finger.
      const box = e.currentTarget.getBoundingClientRect();
      const off = clamp((e.clientY - box.top - box.height / 2) / RADIUS, -0.98, 0.98);
      go(Math.round(spring.values.pos + (Math.asin(off) * 180) / Math.PI / TURN));
      return;
    }
    const speed = e.timeStamp - held.at > 80 ? 0 : clamp(held.speed, -60, 60);
    spring.kick({ pos: speed });
    go(Math.round(spring.values.pos + speed * 0.24));
  };

  const rows = [];
  for (let i = middle - SIDE; i <= middle + SIDE; i++) if (loop || (i >= 0 && i < count)) rows.push(i);
  return (
    <div
      ref={el}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={index}
      aria-valuetext={options[index]}
      aria-disabled={disabled}
      onKeyDown={(e) => {
        if (disabled || e.metaKey || e.ctrlKey || e.altKey) return;
        const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[e.key];
        if (by) go(goal.current + by);
        else if (e.key === "Home") go(goal.current - index);
        else if (e.key === "End") go(goal.current - index + count - 1);
        else if (e.key.length === 1 && e.key !== " ") {
          // Typing jumps to the first value that starts that way.
          const t = typed.current;
          t.text = e.timeStamp - t.at < 700 ? t.text + e.key.toLowerCase() : e.key.toLowerCase();
          t.at = e.timeStamp;
          const hit = options.findIndex((o) => o.toLowerCase().startsWith(t.text));
          if (hit < 0) return;
          go(goal.current - index + hit);
        } else return;
        e.preventDefault();
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        spring.jump({ pos: spring.values.pos });
        drag.current = { id: e.pointerId, y: e.clientY, from: spring.values.pos, at: e.timeStamp, last: e.clientY, speed: 0, moved: false };
      }}
      onPointerMove={(e) => {
        const held = drag.current;
        if (held?.id !== e.pointerId) return;
        const by = held.y - e.clientY;
        if (!held.moved && Math.abs(by) < 4) return;
        held.moved = turning.current = true;
        const dt = Math.max(e.timeStamp - held.at, 4) / 1000;
        held.speed = held.speed * 0.5 + ((held.last - e.clientY) / ROW / dt) * 0.5;
        Object.assign(held, { at: e.timeStamp, last: e.clientY });
        let pos = held.from + by / ROW;
        // Past the last value it drags like elastic.
        if (!loop) pos = pos < 0 ? pos * 0.3 : pos > count - 1 ? count - 1 + (pos - count + 1) * 0.3 : pos;
        spring.jump({ pos });
      }}
      onPointerUp={release}
      onPointerCancel={release}
      className={cn(
        "group/drum relative h-56 min-w-0 cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing",
        "outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent",
      )}
      style={{ flex: `${grow} 1 0`, "--pos": index } as React.CSSProperties}
    >
      {/* The drum itself. Text is drawn by ::before, since it is a picture of the value. */}
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-0 perspective-[700px]">
        <div className="transform-3d" style={{ transform: `translateZ(${-RADIUS}px)` }}>
          {rows.map((i) => (
            <div
              key={i}
              data-text={options[wrap(i, count)]}
              className="absolute inset-x-0 flex items-center justify-center text-lg whitespace-nowrap tabular-nums backface-hidden before:content-[attr(data-text)]"
              style={{
                height: ROW,
                top: -ROW / 2,
                transform: `rotateX(calc((var(--pos) - ${i}) * ${TURN}deg)) translateZ(${RADIUS}px)`,
                opacity: `calc(cos((var(--pos) - ${i}) * ${TURN}deg) * 0.75)`,
              }}
            />
          ))}
        </div>
      </div>
      {/* The same values again, larger and flatter, seen through the bar. */}
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-13 -translate-y-1/2 overflow-hidden bg-surface">
        {rows.map((i) => (
          <div
            key={i}
            data-text={options[wrap(i, count)]}
            className="absolute inset-0 flex items-center justify-center text-2xl font-semibold whitespace-nowrap tabular-nums before:content-[attr(data-text)]"
            style={{ transform: `translateY(calc((${i} - var(--pos)) * ${ROW * 1.3}px))` }}
          />
        ))}
      </div>
      {name && <input type="hidden" name={name} value={options[index]} disabled={disabled} />}
    </div>
  );
}
