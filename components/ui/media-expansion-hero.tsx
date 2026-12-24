"use client";
/**
 * MediaExpansionHero: a small video set inside the headline that opens up to fill the screen as you scroll.
 *
 * Use when: a landing page has one great video or picture and a headline short enough to wrap around it.
 *
 * Usage:
 * ```tsx
 * <MediaExpansionHero
 *   before="Built to"
 *   after="move you"
 *   poster="/reel.jpg"
 *   video="/reel.mp4"
 *   alt="Our workshop in motion"
 * >
 *   <h3>Twelve years of making things move.</h3>
 * </MediaExpansionHero>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { phase, useInView, useReducedMotion, useScrollScene } from "@/lib/motion";

export type MediaExpansionHeroProps = {
  /** Words before the media. Two or three short ones. */
  before: string;
  /** Words after the media. */
  after: string;
  /** Picture shown until the video plays, and on its own when there is no video. */
  poster: string;
  /** What the media shows. Leave empty when it is only decoration. */
  alt?: string;
  /** A short, silent loop. It plays only on screen, and never with reduced motion. */
  video?: string;
  description?: string;
  /** Buttons or links under the description. */
  actions?: React.ReactNode;
  /** Shown over the media once it fills the screen. */
  children?: React.ReactNode;
  /** How long the effect lasts, in screen heights. */
  screens?: number;
  className?: string;
};

export function MediaExpansionHero({
  before,
  after,
  poster,
  alt = "",
  video,
  description,
  actions,
  children,
  screens = 2.8,
  className,
}: MediaExpansionHeroProps) {
  const ref = React.useRef<HTMLElement>(null);
  const player = React.useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref);
  const [paused, setPaused] = React.useState(false);
  const scrollTo = useScrollScene(ref);

  const playing = inView && !reduced && !paused;
  React.useEffect(() => {
    // play() is refused in some power-saving modes; the poster is fine then.
    if (playing) player.current?.play().catch(() => {});
    else player.current?.pause();
  }, [playing]);

  const word = "display text-[clamp(2.75rem,7.6cqw,8.5rem)] whitespace-nowrap motion-reduce:transform-none! motion-reduce:text-5xl motion-reduce:whitespace-normal";
  // Before the phone breakpoint the words sit above and below the media, so they leave up and down.
  const leave = (side: 1 | -1) =>
    ({
      "--side": side,
      transform:
        "perspective(1000px) translate3d(calc(var(--z) * var(--side) * var(--out-x)), calc(var(--z) * var(--side) * var(--out-y)), calc(var(--z) * 260px)) rotateY(calc(var(--z) * var(--side) * var(--turn)))",
    }) as React.CSSProperties;

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens, "--z": phase(0.04, 0.72), "--end": phase(0.74, 0.92) } as React.CSSProperties}
      className={cn("@container h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <div className="@container-size sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip [--h:42cqh] [--out-x:0cqw] [--out-y:60cqh] [--turn:0deg] [--w:62cqw] motion-reduce:static motion-reduce:flex motion-reduce:h-auto motion-reduce:flex-col motion-reduce:pt-14 motion-reduce:[container-type:normal] @3xl:[--h:46cqh] @3xl:[--out-x:58cqw] @3xl:[--out-y:0cqh] @3xl:[--turn:-28deg] @3xl:[--w:21cqw]">
        <div
          style={{
            clipPath:
              "inset(calc((1 - var(--z)) * (50cqh - var(--h) / 2)) calc((1 - var(--z)) * (50cqw - var(--w) / 2)) round calc((1 - var(--z)) * 1.75rem))",
          }}
          className="absolute inset-0 will-change-[clip-path] motion-reduce:relative motion-reduce:inset-auto motion-reduce:order-2 motion-reduce:mx-auto motion-reduce:mt-10 motion-reduce:aspect-video motion-reduce:w-[calc(100%-2.5rem)] motion-reduce:max-w-5xl motion-reduce:overflow-hidden motion-reduce:rounded-ui motion-reduce:[clip-path:none]!"
        >
          <div
            style={{ transform: "scale(calc(1 - (1 - var(--z)) * var(--shrink)))" }}
            className="size-full [--shrink:0.1] motion-reduce:transform-none! @3xl:[--shrink:0.42]"
          >
            {video ? (
              <video ref={player} src={video} poster={poster} aria-label={alt || undefined} aria-hidden={!alt || undefined} muted loop playsInline preload="metadata" className="size-full object-cover" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- pasted into projects that may not use Next.js
              <img src={poster} alt={alt} className="size-full object-cover" />
            )}
          </div>
        </div>

        {/* On top of the media, so the words pass in front of it as it grows. */}
        <h2
          onFocus={() => scrollTo(0)}
          className="pointer-events-none absolute inset-0 grid grid-rows-[1fr_var(--h)_1fr] justify-items-center gap-5 motion-reduce:static motion-reduce:flex motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-4 motion-reduce:gap-y-0 motion-reduce:px-5 motion-reduce:text-center @3xl:grid-cols-[1fr_var(--w)_1fr] @3xl:grid-rows-1 @3xl:items-center @3xl:gap-[2.2cqw]"
        >
          <span style={leave(-1)} className={cn(word, "self-end @3xl:self-auto @3xl:justify-self-end")}>
            {before}{" "}
          </span>
          <span style={leave(1)} className={cn(word, "row-start-3 self-start @3xl:col-start-3 @3xl:row-start-1 @3xl:self-auto @3xl:justify-self-start")}>
            {after}
          </span>
        </h2>

        {(description || actions) && (
          <div
            onFocus={() => scrollTo(0)}
            style={{ transform: "translateY(calc(var(--z) * 40cqh))" }}
            className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-5 pb-[4cqh] text-center motion-reduce:static motion-reduce:transform-none! motion-reduce:pt-6 @3xl:pb-[6cqh]"
          >
            {description && <p className="hidden max-w-md leading-relaxed text-pretty text-muted motion-reduce:block @3xl:block">{description}</p>}
            {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
          </div>
        )}

        {children && (
          <div
            onFocus={() => scrollTo(1)}
            style={{ transform: "translateY(calc((1 - var(--end)) * 102%))" }}
            className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background from-35% via-background/75 to-transparent px-5 pt-32 pb-10 motion-reduce:static motion-reduce:order-3 motion-reduce:transform-none! motion-reduce:bg-none motion-reduce:pt-10 @3xl:px-12"
          >
            {children}
          </div>
        )}

        {video && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Play video" : "Pause video"}
            className="absolute right-4 bottom-4 grid size-9 cursor-pointer place-items-center rounded-control border border-border bg-background text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hidden"
          >
            <svg aria-hidden viewBox="0 0 12 12" fill="currentColor" className="size-3">
              <path d={paused ? "M3 1.5 10.5 6 3 10.5Z" : "M2.5 1.5h2.5v9H2.5ZM7 1.5h2.5v9H7Z"} />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
