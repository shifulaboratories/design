"use client";
/**
 * SpeechCatcher: talk becomes a landscape of sound, the sound becomes words, and the parts that matter jump out as cards for tasks, dates and people.
 *
 * Use when: a meeting, call or dictation tool should turn speech into tasks and dates while people watch.
 *
 * Usage:
 * ```tsx
 * <SpeechCatcher
 *   lines={[
 *     { speaker: "Ana", words: ["Can we", { text: "launch on the 14th?", id: "launch", kind: "date", title: "Launch", detail: "Thu 14 May" }] },
 *   ]}
 *   level={() => meter.volume}
 * />
 * ```
 * For live speech, add to `lines` as words arrive. It speaks whatever it hasn't yet.
 */
import * as React from "react";
import { CalendarDays, CircleCheck, Lightbulb, Pause, Play, RotateCcw, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp, useInView, useReducedMotion } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneSetup } from "@/lib/scene";

export type Catch = {
  text: string;
  id: string;
  kind: "task" | "date" | "person" | "idea";
  /** What the card says. */
  title: string;
  detail?: string;
};
export type SpeechLine = { speaker: string; /** A few words at a time. Give the ones worth keeping as objects. */ words: (string | Catch)[] };

export type SpeechCatcherProps = {
  lines: SpeechLine[];
  /** Words spoken per second. */
  pace?: number;
  /** How loud it is right now, from 0 to 1. Without it the sound is acted out. */
  level?: () => number;
  /** Called when a card lands. */
  onCatch?: (item: Catch) => void;
  className?: string;
};

const looks = {
  task: { icon: CircleCheck, name: "Task" },
  date: { icon: CalendarDays, name: "Date" },
  person: { icon: UserRound, name: "Person" },
  idea: { icon: Lightbulb, name: "Idea" },
};

const RIDGES = 34;
const POINTS = 72;

function createSound(level?: () => number) {
  let push = 0;
  let live = false;
  const random = seeded(5);
  /** One moment of sound: a few hills, taller in the middle. */
  const moment = (loud: number, t: number) => {
    const hills = Array.from({ length: 5 }, (_, i) => ({ at: 0.5 + Math.sin(t * (0.7 + i * 0.33) + i * 2.1) * 0.3, wide: 0.03 + random() * 0.05, tall: 0.35 + random() * 0.75 }));
    return Float32Array.from({ length: POINTS }, (_, k) => {
      const x = k / (POINTS - 1);
      const middle = Math.exp(-(((x - 0.5) / 0.24) ** 2));
      const hill = hills.reduce((sum, h) => sum + h.tall * Math.exp(-(((x - h.at) / h.wide) ** 2)), 0);
      return (hill * middle * loud + random() * 0.05 * (0.3 + loud) * (0.4 + middle)) * 1;
    });
  };
  const past = Array.from({ length: RIDGES }, (_, i) => moment(0.25 + 0.6 * Math.abs(Math.sin(i * 0.8)), i * 0.4));

  const setup: SceneSetup = (canvas) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    let loud = 0;
    let slide = 0;
    let speed = 1;
    return {
      draw(f) {
        begin2d(ctx, f);
        const { width: w, height: h, colors } = f;
        if (!f.still) {
          push *= Math.exp(-f.dt * 3.2);
          loud = damp(loud, live ? (level ? clamp(level()) : clamp(0.12 + push)) : 0, 16, f.dt);
          speed = damp(speed, live ? 1 : 0, 2, f.dt);
          slide += f.dt * 13 * speed;
          for (; slide >= 1; slide--) {
            past.pop();
            past.unshift(moment(loud, f.time));
          }
        }
        // Older sound sits further back: higher up, narrower and fainter.
        for (let i = RIDGES - 1; i >= 0; i--) {
          const back = clamp((i + slide) / RIDGES);
          const deep = 1 - (1 - back) ** 1.7;
          const y0 = lerp(h - 16, h * 0.3, deep);
          const wide = lerp(w * 1.04, w * 0.5, deep);
          const tall = lerp(h * 0.62, h * 0.2, deep);
          const fresh = clamp(1 - back * 5);
          const row = past[i];
          ctx.beginPath();
          for (let k = 0; k < POINTS; k++) {
            const x = (w - wide) / 2 + (k / (POINTS - 1)) * wide;
            const y = y0 - row[k] * tall * 0.72;
            if (k) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          const line = ctx.createLinearGradient((w - wide) / 2, 0, (w + wide) / 2, 0);
          const ink = mix(colors.foreground, colors.accent, fresh);
          const strong = (1 - back) ** 0.8 * 0.85 * (i === 0 ? slide : 1);
          for (const [at, a] of [[0, 0], [0.2, 0.55], [0.5, 1], [0.8, 0.55], [1, 0]]) line.addColorStop(at, alpha(ink, a * strong));
          ctx.save();
          ctx.lineTo((w + wide) / 2, y0 + 40);
          ctx.lineTo((w - wide) / 2, y0 + 40);
          ctx.closePath();
          ctx.clip();
          ctx.clearRect(0, 0, w, h);
          const body = ctx.createLinearGradient(0, y0 - tall * 0.8, 0, y0);
          body.addColorStop(0, alpha(ink, 0.2 * strong));
          body.addColorStop(1, alpha(ink, 0));
          ctx.fillStyle = body;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          ctx.beginPath();
          for (let k = 0; k < POINTS; k++) ctx[k ? "lineTo" : "moveTo"]((w - wide) / 2 + (k / (POINTS - 1)) * wide, y0 - row[k] * tall * 0.72);
          ctx.strokeStyle = line;
          ctx.lineWidth = lerp(2.2, 0.8, back);
          ctx.lineJoin = "round";
          ctx.stroke();
        }
      },
    };
  };
  return {
    setup,
    speak(size: number) {
      push = Math.min(1, push + 0.45 + size * 0.05);
    },
    run(on: boolean) {
      live = on;
    },
  };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const smooth = "cubic-bezier(.2,.8,.2,1)";

/** Lifts a card off the words it came from and swings it into its place. */
function fly(card: HTMLElement, words: HTMLElement) {
  const from = words.getBoundingClientRect(), to = card.getBoundingClientRect();
  const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
  const small = Math.min(1, (from.width + 24) / to.width);
  card.animate(
    [
      { transform: `perspective(900px) translate(${x}px, ${y}px) scale(${small})`, opacity: 0, easing: "ease-out" },
      { transform: `perspective(900px) translate(${x}px, ${y - 16}px) scale(${small})`, opacity: 1, offset: 0.22, easing: "cubic-bezier(.5,0,.2,1)" },
      { transform: `perspective(900px) translate(${x * 0.35}px, ${y * 0.4 - 46}px) scale(.96) rotateY(${x > 0 ? 28 : -28}deg) rotateZ(${x > 0 ? 5 : -5}deg)`, offset: 0.6, easing: "cubic-bezier(.3,.6,.3,1)" },
      { transform: "perspective(900px) scale(1.04)", offset: 0.86 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 1100, fill: "backwards" },
  );
}

export function SpeechCatcher({ lines, pace = 3.4, level, onCatch, className }: SpeechCatcherProps) {
  const root = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root, { amount: 0.2 });
  const [paused, setPaused] = React.useState(false);
  const [count, setSpoken] = React.useState(0);
  const [round, setRound] = React.useState(0);
  const flat = React.useMemo(() => lines.flatMap((line, l) => line.words.map((word, w) => ({ word, l, w }))), [lines]);
  const spoken = reduced ? flat.length : count;
  const live = inView && !paused && !reduced && spoken < flat.length;
  const levelRef = React.useRef(level);
  const caught = React.useRef(onCatch);
  React.useEffect(() => {
    levelRef.current = level;
    caught.current = onCatch;
  });
  const acted = !level;
  // eslint-disable-next-line react-hooks/refs -- read on each frame, not while rendering
  const sound = React.useMemo(() => createSound(acted ? undefined : () => levelRef.current?.() ?? 0), [acted]);

  React.useEffect(() => sound.run(live), [sound, live]);
  React.useEffect(() => {
    if (!live) return;
    const { word, w } = flat[spoken];
    const text = typeof word === "string" ? word : word.text;
    // Longer words take longer, and a new speaker takes a breath.
    const wait = (text.split(" ").length / pace) * 1000 * 0.8 + (w === 0 && spoken > 0 ? 650 : 120);
    const timer = setTimeout(() => {
      sound.speak(text.length);
      setSpoken((n) => n + 1);
    }, wait);
    return () => clearTimeout(timer);
  }, [live, flat, spoken, pace, sound]);

  const isSpoken = (l: number, w: number) => {
    const at = flat.findIndex((f) => f.l === l && f.w === w);
    return at < spoken;
  };
  const catches = flat.flatMap(({ word }, i) => (typeof word === "string" ? [] : [{ item: word, done: i < spoken }]));
  const land = React.useCallback((card: HTMLLIElement | null) => {
    const words = card && root.current?.querySelector<HTMLElement>(`[data-catch="${CSS.escape(card.dataset.card!)}"]`);
    if (words && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) fly(card, words);
  }, []);
  const done = catches.filter((c) => c.done).length;
  React.useEffect(() => {
    if (done) caught.current?.(catches[done - 1].item);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per card
  }, [done]);

  return (
    <section ref={root} aria-label="Live transcript" className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <div className="grid gap-x-8 gap-y-5 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <div className="relative">
            <Scene setup={sound.setup} pauseButton={false} className="h-44 w-full overflow-clip @2xl:h-56" />
            <button
              type="button"
              aria-label={spoken >= flat.length ? "Play again" : paused ? "Listen" : "Pause listening"}
              onClick={() => {
                if (spoken < flat.length) return setPaused((p) => !p);
                setSpoken(0);
                setPaused(false);
                setRound((r) => r + 1);
              }}
              className={cn("absolute top-0 right-0 grid size-9 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted transition-colors motion-reduce:transition-none hover:text-foreground motion-reduce:hidden", ring)}
            >
              {spoken >= flat.length ? <RotateCcw aria-hidden className="size-4" /> : paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
            </button>
          </div>
          <ol key={round} className="mt-1 flex flex-col gap-3">
            {lines.map((line, l) => (
              <li key={l} className={cn("transition-opacity duration-300 motion-reduce:transition-none", !isSpoken(l, 0) && "invisible opacity-0")}>
                <p className="text-xs font-medium text-muted">{line.speaker}</p>
                <p className="mt-0.5 text-lg leading-relaxed tracking-tight">
                  {line.words.map((word, w) => {
                    const on = isSpoken(l, w);
                    const chip = typeof word !== "string";
                    return (
                      <React.Fragment key={w}>
                        <span data-catch={chip ? word.id : undefined} data-on={on || undefined} className={cn("sd-speech-word", chip && "sd-speech-catch font-medium", !on && "invisible")}>
                          {chip ? word.text : word}
                        </span>{" "}
                      </React.Fragment>
                    );
                  })}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <ul aria-label="Caught so far" aria-live="polite" className="grid content-start gap-2.5 @md:grid-cols-2 @2xl:grid-cols-1">
          {catches.map(({ item, done: landed }) => {
            const { icon: Icon, name } = looks[item.kind];
            // Empty places keep the layout still until their card arrives.
            if (!landed) return <li key={`${round}-${item.id}-empty`} aria-hidden className="h-17 rounded-ui border border-dashed border-border" />;
            return (
              <li key={`${round}-${item.id}`} ref={land} data-card={item.id} className="relative z-10 flex h-17 items-center gap-3 rounded-ui border border-border bg-surface px-3 shadow-ui">
                <span className="grid size-9 shrink-0 place-items-center rounded-[calc(var(--radius)*0.7)] bg-surface-2 text-foreground">
                  <Icon aria-hidden className="size-4.5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{item.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {name}
                    {item.detail && ` · ${item.detail}`}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <style href="sd-speech-catcher" precedence="default">{`
        .sd-speech-word { display: inline-block }
        .sd-speech-catch { background: linear-gradient(var(--accent), var(--accent)) 0 100% / 100% 2px no-repeat }
        @keyframes sd-speech-drop { from { transform: translateY(-26px) scale(1.12); filter: blur(5px) } }
        @keyframes sd-speech-mark { from { background-size: 0 2px } }
        @media (prefers-reduced-motion: no-preference) {
          .sd-speech-word[data-on] { animation: sd-speech-drop .5s ${smooth} backwards }
          .sd-speech-catch[data-on] { animation: sd-speech-drop .5s ${smooth} backwards, sd-speech-mark .5s .25s ${smooth} backwards }
        }
      `}</style>
    </section>
  );
}
