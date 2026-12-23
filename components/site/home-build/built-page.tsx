"use client";

/**
 * The page the keyboard turns into. Anything with `data-key` is what that key lands as, and anything with
 * `data-flip` turns over by itself when the theme changes. The parts are real: the buttons, links, days and
 * install command all work.
 */
import * as React from "react";
import { Command } from "@/components/site/copy-button";
import { HoverLink as Link } from "@/components/site/hover-link";
import { buttonVariants } from "@/components/ui/button";
import { installCommand } from "@/lib/links";
import { themeStyle, type Theme } from "@/lib/themes";
import { cn } from "@/lib/utils";

export type Tile = { name: string; title: string };

const themeKeys = ["control", "alt", "meta", "-"];
const wallKeys = [..."asdfghjkl"];
const barKeys = [..."qwertyuiop"];
const bars = [38, 52, 45, 64, 58, 49, 71, 66, 84, 100];
const dayKeys = [..."zxcvbnm"];
const days = ["M", "T", "W", "T", "F", "S", "S"];
const stats = [
  { key: ",", name: "Visitors", value: "8,204" },
  { key: ".", name: "Orders", value: "312" },
  { key: "/", name: "Returning", value: "41%" },
];
const WEEKS = 4;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const card = "rounded-ui border border-border bg-surface shadow-ui";

export type BuiltPageProps = {
  /** The look it is built in. Later ones are put on each part as it turns over. */
  first: Theme;
  looks: Theme[];
  /** Which of the looks is on now. */
  on: number;
  onPick: (index: number) => void;
  headline: React.ReactNode;
  note: string;
  wall: Tile[];
  action: string;
  onAction: () => void;
  browse: string;
};

export function BuiltPage({ first, looks, on, onPick, headline, note, wall, action, onAction, browse }: BuiltPageProps) {
  const [day, setDay] = React.useState(2);
  const [week, setWeek] = React.useState(1);
  // The same object every time, so React leaves alone the theme each part has turned to since.
  const flip = React.useMemo(() => ({ "data-flip": "", "data-theme": first.slug, style: themeStyle(first) }), [first]);
  const arrow = cn("grid h-full cursor-pointer place-items-center rounded-control text-muted hover:text-foreground disabled:cursor-default disabled:opacity-40", focus);

  return (
    <div
      className={cn(
        "mx-auto grid h-full w-full max-w-7xl gap-2.5 px-4 pt-[4.25rem] pb-3 *:min-h-0 *:min-w-0 lg:gap-4 lg:px-8 lg:pt-20 lg:pb-8",
        "grid-cols-[3fr_2fr] grid-rows-[auto_auto_auto_minmax(0,1.35fr)_minmax(0,1fr)_auto_auto] [grid-template-areas:'menu_menu'_'head_head'_'act_act'_'wall_stats'_'chart_chart'_'days_days'_'code_code']",
        "lg:grid-cols-[3fr_5fr_2fr_6fr] lg:grid-rows-[auto_minmax(0,1fr)_auto_auto_minmax(0,0.75fr)] lg:[grid-template-areas:'menu_menu_menu_menu'_'head_head_wall_wall'_'act_act_wall_wall'_'code_code_wall_wall'_'stats_chart_chart_days']",
      )}
    >
      <div className="flex items-center gap-1 [grid-area:menu] lg:gap-2">
        <span {...flip} className="mr-auto flex">
          <span data-key="escape" className="size-8 rounded-control bg-accent lg:size-9" />
        </span>
        <div role="group" aria-label="Theme" className="flex gap-1 lg:gap-2">
          {looks.map((look, i) => (
            <span key={look.slug} {...flip} className="flex">
              <button
                type="button"
                data-key={themeKeys[i]}
                aria-pressed={on === i}
                onClick={() => onPick(i)}
                className={cn(
                  "h-8 cursor-pointer rounded-control border border-border bg-surface px-2.5 font-sans text-xs font-medium text-foreground lg:h-9 lg:px-4 lg:text-sm",
                  on === i && "border-foreground",
                  focus,
                )}
              >
                {look.name}
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-center gap-1.5 [grid-area:head] lg:justify-end lg:gap-4 lg:pb-3">
        {headline}
        <div {...flip} data-fade="" className="font-sans text-foreground">
          <p className="text-sm text-muted lg:text-lg">{note}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 [grid-area:act] lg:flex lg:gap-3">
        <div {...flip} className="grid">
          <button type="button" data-key="enter" data-main="" onClick={onAction} className={buttonVariants({ variant: "accent", className: "h-11 cursor-pointer px-2 font-sans text-sm normal-case tracking-normal lg:h-12 lg:px-6" })}>
            {action}
          </button>
        </div>
        <div {...flip} className="grid">
          <Link href="/components" data-key="shift" className={buttonVariants({ variant: "outline", className: "h-11 bg-surface px-2 font-sans text-sm normal-case tracking-normal lg:h-12 lg:px-6" })}>
            {browse}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 grid-rows-3 gap-1.5 [grid-area:wall] *:min-h-0 lg:gap-3">
        {wall.slice(0, 9).map((tile, i) => (
          <div key={tile.name} {...flip} className="grid">
            <Link
              href={`/components/${tile.name}`}
              data-key={wallKeys[i]}
              className={cn("group relative min-h-0 overflow-hidden rounded-[calc(var(--radius)*0.7)] border border-border bg-surface-2", focus)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
              <img src={`/thumbs/shifu/${tile.name}.webp`} alt={tile.title} decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
            </Link>
          </div>
        ))}
      </div>

      <div className="grid grid-rows-3 gap-1.5 [grid-area:stats] *:min-h-0 lg:gap-3">
        {stats.map((stat) => (
          <div key={stat.key} {...flip} className="grid">
            <div data-key={stat.key} className={cn(card, "flex min-h-0 flex-col justify-center px-3 font-sans leading-tight lg:px-4")}>
              <span className="text-[0.6875rem] text-muted lg:text-xs">{stat.name}</span>
              <span className="text-lg font-semibold tracking-tight text-foreground lg:text-xl">{stat.value}</span>
            </div>
          </div>
        ))}
      </div>

      <div {...flip} className="grid [grid-area:chart]">
        <div data-key="tab" className={cn(card, "flex min-h-0 flex-col gap-2 p-3 font-sans lg:p-5")}>
          <div className="flex justify-between text-xs text-foreground lg:text-sm">
            <span className="font-medium">Sales</span>
            <span className="text-muted">Last 10 weeks</span>
          </div>
          <div aria-hidden className="flex min-h-0 flex-1 items-end gap-1.5 lg:gap-3">
            {bars.map((height, i) => (
              <div key={i} data-key={barKeys[i]} style={{ height: `${height}%` }} className={cn("flex-1 rounded-t-[min(var(--radius),6px)]", i === bars.length - 1 ? "bg-accent" : "bg-foreground/25")} />
            ))}
          </div>
        </div>
      </div>

      <div {...flip} className="grid [grid-area:days]">
        <div data-key="backspace" className={cn(card, "flex flex-col justify-center gap-2 p-2.5 font-sans lg:gap-4 lg:p-5")}>
          <span className="hidden text-sm font-medium text-foreground lg:block">Book a visit</span>
          <div role="group" aria-label="Pick a day in March" className="grid grid-cols-[1.5rem_repeat(7,minmax(0,1fr))_1.5rem] gap-1 lg:gap-2">
            <button type="button" data-key="arrowleft" aria-label="Week before" disabled={week === 0} onClick={() => setWeek(week - 1)} className={arrow}>
              ‹
            </button>
            {days.map((name, i) => (
              <button
                key={i}
                type="button"
                data-key={dayKeys[i]}
                aria-pressed={day === i}
                aria-label={`March ${week * 7 + i + 1}`}
                onClick={() => setDay(i)}
                className={cn(
                  "flex h-11 cursor-pointer flex-col items-center justify-center rounded-[min(var(--control-radius),12px)] text-xs leading-tight lg:h-16 lg:text-sm",
                  day === i ? "bg-primary text-primary-foreground" : "bg-surface-2 text-foreground",
                  focus,
                )}
              >
                <span>{name}</span>
                <span className="font-semibold">{week * 7 + i + 1}</span>
              </button>
            ))}
            <button type="button" data-key="arrowright" aria-label="Week after" disabled={week === WEEKS - 1} onClick={() => setWeek(week + 1)} className={arrow}>
              ›
            </button>
          </div>
        </div>
      </div>

      <div {...flip} className="grid [grid-area:code] [@media(max-height:620px)]:hidden">
        <div data-key=" " className="min-w-0 rounded-control bg-surface">
          <Command value={installCommand([`theme-${looks[on].slug}`])} className="rounded-[inherit] bg-transparent [&_button]:rounded-control" />
        </div>
      </div>
    </div>
  );
}
