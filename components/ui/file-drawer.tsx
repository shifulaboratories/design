"use client";
/**
 * FileDrawer: tabs as folders in a drawer. Pick one and its page flies out, unfolds in front of you,
 * and the last one files itself back where it came from.
 *
 * Use when: records or documents are grouped under a few headings, like a client file, a case or a project archive.
 *
 * Usage:
 * ```tsx
 * <FileDrawer
 *   label="Client file"
 *   drawer="Northwind, 2026"
 *   folders={[
 *     { label: "Contract", content: <Contract /> },
 *     { label: "Invoices", content: <Invoices /> },
 *     { label: "Notes", content: <Notes /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";

export type FileDrawerFolder = {
  /** On the folder's tab. Must be unique. */
  label: string;
  /** What is written on its page. */
  content: React.ReactNode;
};

export type FileDrawerProps = {
  /** Three to six, back of the drawer first. */
  folders: FileDrawerFolder[];
  /** Names the tabs for screen readers. */
  label: string;
  /** Written on the drawer's label. */
  drawer?: string;
  defaultIndex?: number;
  onChange?: (index: number) => void;
  /** Size of the page that comes out. Give it a height. */
  pageClassName?: string;
  className?: string;
};

/** Pixels each folder stands above the one in front. */
const ROW = 36;
const OUT = { duration: 760, easing: "linear" };
const IN = { duration: 520, easing: "linear" };

export function FileDrawer({ folders, label, drawer, defaultIndex = 0, onChange, pageClassName, className }: FileDrawerProps) {
  const id = React.useId();
  const count = folders.length;
  const reduced = useReducedMotion();
  const [index, setIndex] = React.useState(defaultIndex);
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const files = React.useRef<(HTMLDivElement | null)[]>([]);
  const pages = React.useRef<(HTMLDivElement | null)[]>([]);
  const front = React.useRef<HTMLDivElement>(null);

  /** Where a page sits inside its folder: small, behind the tab. */
  const filed = (i: number) => {
    const [page, tab] = [pages.current[i]!, tabs.current[i]!];
    const [a, b] = [page.getBoundingClientRect(), tab.getBoundingClientRect()];
    const stage = front.current!.parentElement!.getBoundingClientRect();
    // Measured without the page's own transform: it is centred at the bottom of the stage.
    const top = stage.bottom - (stage.bottom - stage.top - page.offsetTop);
    return { x: b.left + b.width / 2 - (stage.left + stage.width / 2), y: b.top - top, w: a.width };
  };

  const go = (to: number) => {
    if (to === index) return;
    const before = index;
    setIndex(to);
    onChange?.(to);
    if (reduced) return;
    const deep = (i: number) => i * 2 + 1;
    const top = count * 2 + 2;
    const [coming, going] = [pages.current[to]!, pages.current[before]!];
    [coming, going].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

    const a = filed(to);
    const tilt = a.x > 0 ? 1 : -1;
    coming.animate(
      [
        { transform: `translate(${a.x}px, ${a.y + 10}px) scale(0.2)`, zIndex: deep(to), visibility: "visible", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        { transform: `translate(${a.x}px, ${a.y - 92}px) scale(0.24) rotate(${tilt * 7}deg)`, zIndex: deep(to), visibility: "visible", offset: 0.3, easing: "step-start" },
        { transform: `translate(${a.x}px, ${a.y - 92}px) scale(0.24) rotate(${tilt * 7}deg)`, zIndex: top, visibility: "visible", offset: 0.301, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
        { transform: `translate(${a.x * 0.1}px, 12px) scale(1.035) rotate(${-tilt * 1.6}deg) rotateX(-9deg)`, zIndex: top, visibility: "visible", offset: 0.76, easing: "ease-in-out" },
        { transform: "none", zIndex: top, visibility: "visible" },
      ],
      OUT,
    );
    const b = filed(before);
    going.animate(
      [
        { transform: "none", zIndex: top - 1, visibility: "visible", easing: "cubic-bezier(0.6, 0, 0.5, 1)" },
        { transform: `translate(${b.x}px, ${b.y - 70}px) scale(0.22) rotate(${b.x > 0 ? -6 : 6}deg)`, zIndex: top - 1, visibility: "visible", offset: 0.66, easing: "step-start" },
        { transform: `translate(${b.x}px, ${b.y - 70}px) scale(0.22) rotate(0deg)`, zIndex: deep(before), visibility: "visible", offset: 0.661, easing: "ease-in" },
        { transform: `translate(${b.x}px, ${b.y + 14}px) scale(0.2)`, zIndex: deep(before), visibility: "visible" },
      ],
      IN,
    );
    // Folders give as paper leaves and lands.
    const nudge = (i: number, delay: number, by: number) =>
      files.current[i]?.animate(
        [{ transform: "none" }, { transform: `translateY(${by}px) rotateX(${-by * 0.7}deg)` }, { transform: `translateY(${-by * 0.35}px)` }, { transform: "none" }],
        { duration: 420, delay, easing: "ease-out" },
      );
    nudge(to, 0, -13);
    nudge(before, IN.duration * 0.86, 9);
    front.current?.animate([{ transform: "none" }, { transform: "translateY(4px)" }, { transform: "translateY(-1.5px)" }, { transform: "none" }], { duration: 380, delay: OUT.duration * 0.7 });
  };

  return (
    <div className={cn("@container w-full max-w-2xl text-foreground", className)}>
      <div className="relative isolate pt-10 pb-20 perspective-[1300px]">
        {/* Inside of the drawer, in shadow. */}
        <div aria-hidden className="absolute inset-x-[2%] bottom-6 rounded-t-ui bg-foreground/15" style={{ top: 40 + ROW * 1.5 }} />
        <div
          role="tablist"
          aria-label={label}
          onKeyDown={(e) => {
            const to = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: count - 1 }[e.key];
            if (to === undefined) return;
            e.preventDefault();
            const next = (to + count) % count;
            go(next);
            tabs.current[next]?.focus();
          }}
          className="contents"
        >
          {folders.map((folder, i) => {
            const back = count - 1 - i;
            const tone = `color-mix(in oklab, var(--surface-2), var(--accent) ${i === index ? 100 : 12 + i * 5}%)`;
            return (
              <div
                key={folder.label}
                ref={(el) => {
                  files.current[i] = el;
                }}
                role="presentation"
                className="pointer-events-none absolute bottom-6 origin-bottom"
                style={{ zIndex: i * 2 + 2, top: 40 + i * ROW, insetInline: `${2.5 + back * 0.9}%` }}
              >
                <div role="presentation" className="relative h-full drop-shadow-[0_-3px_5px_rgb(0_0_0/0.13)]">
                  <button
                    ref={(el) => {
                      tabs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`${id}-tab-${i}`}
                    aria-selected={i === index}
                    aria-controls={`${id}-panel-${i}`}
                    tabIndex={i === index ? 0 : -1}
                    onClick={() => go(i)}
                    className={cn(
                      "pointer-events-auto absolute top-0 h-11 min-w-0 truncate rounded-t-[0.7rem] px-3 pb-1.5 text-left text-sm font-medium transition-[translate] duration-300 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-foreground motion-reduce:transition-none @md:px-4",
                      i === index ? "text-accent-foreground" : "text-foreground hover:-translate-y-1.5",
                    )}
                    style={{ background: tone, width: "31%", left: `${count > 1 ? 3 + (i / (count - 1)) * 63 : 3}%` }}
                  >
                    {folder.label}
                  </button>
                  <div className="pointer-events-auto absolute inset-x-0 top-9 bottom-0 rounded-t-[0.6rem] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]" style={{ background: tone }} />
                </div>
              </div>
            );
          })}
        </div>

        <div aria-hidden style={{ height: count * ROW + 14 }} />
        {folders.map((folder, i) => (
          <div
            key={folder.label}
            ref={(el) => {
              pages.current[i] = el;
            }}
            role="tabpanel"
            id={`${id}-panel-${i}`}
            aria-labelledby={`${id}-tab-${i}`}
            inert={i !== index}
            className={cn(
              "mx-auto h-72 w-[88%] origin-top overflow-auto rounded-t-[0.4rem] bg-background p-[clamp(1.1rem,4cqi,2rem)] pb-10 shadow-[0_-6px_24px_rgb(0_0_0/0.16),0_0_0_1px_var(--border)]",
              i === index ? "relative" : "invisible absolute inset-x-0",
              pageClassName,
            )}
            style={{ zIndex: count * 2 + 2, top: i === index ? undefined : 40 + count * ROW + 14 }}
          >
            {folder.content}
          </div>
        ))}

        <div
          ref={front}
          aria-hidden
          className="absolute inset-x-0 bottom-0 grid h-26 place-items-center rounded-ui border border-border shadow-[0_22px_34px_-14px_rgb(0_0_0/0.35),inset_0_2px_0_rgb(255_255_255/0.3)]"
          style={{ zIndex: count * 2 + 4, background: "linear-gradient(180deg, color-mix(in oklab, var(--surface-2), var(--foreground) 5%), color-mix(in oklab, var(--surface-2), var(--foreground) 16%))" }}
        >
          <span className="flex flex-col items-center gap-2.5">
            {drawer && <span className="max-w-full truncate rounded-[3px] border-2 border-muted/60 bg-background px-4 py-1.5 text-sm font-medium shadow-[inset_0_1px_3px_rgb(0_0_0/0.18)]">{drawer}</span>}
            <span className="h-3 w-24 rounded-b-full bg-linear-to-b from-foreground/20 to-foreground/55 shadow-[0_3px_4px_rgb(0_0_0/0.2)]" />
          </span>
        </div>
      </div>
    </div>
  );
}
