"use client";
/**
 * GlassFolder: a frosted glass folder with pictures tucked inside. It opens on a hinge and they fly out into a fan.
 *
 * Use when: a set of files, projects or photos should stay tidy until someone asks for it, like on a portfolio home or a client portal.
 *
 * Usage:
 * ```tsx
 * <GlassFolder
 *   name="Brand kit"
 *   detail="5 files"
 *   items={[
 *     { src: "/kit/logo.jpg", alt: "Logo sheet", title: "Logo", href: "/kit/logo" },
 *     { src: "/kit/type.jpg", alt: "Type specimen", title: "Type", href: "/kit/type" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type GlassFolderItem = {
  src: string;
  alt: string;
  title: string;
  href?: string;
};

export type GlassFolderProps = {
  /** Written on the front. */
  name: string;
  /** Second line, like the number of files. */
  detail?: string;
  /** Three to seven look best. */
  items: GlassFolderItem[];
  defaultOpen?: boolean;
  className?: string;
};

/** A spring that overshoots once and settles. */
const spring = "linear(0, 0.013, 0.05 4%, 0.21 9%, 0.64 19%, 0.87 25%, 1.02 31%, 1.09 37%, 1.105 42%, 1.09 48%, 1.02 62%, 0.995 72%, 0.99 80%, 1)";

export function GlassFolder({ name, detail, items, defaultOpen = false, className }: GlassFolderProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const id = React.useId();
  const middle = (items.length - 1) / 2;

  return (
    <div
      data-open={open || undefined}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        e.currentTarget.querySelector<HTMLElement>("[aria-expanded]")?.focus();
      }}
      style={{ "--spring": spring } as React.CSSProperties}
      className={cn("group/folder @container relative isolate grid h-[34rem] w-full place-items-end justify-center overflow-clip pb-16", className)}
    >
      {/* Everything scales from the folder's width. */}
      <div className="relative aspect-[1.35] w-(--w) perspective-[1100px] [--w:min(21rem,49cqw)]">
        <div aria-hidden className="absolute inset-x-[6%] -bottom-3 h-8 rounded-full bg-black/35 blur-xl" />
        {/* Back of the folder, with its tab. */}
        <div aria-hidden className="absolute inset-0 bg-accent [clip-path:shape(from_0%_12%,curve_to_5%_0%_with_0%_0%,line_to_34%_0%,curve_to_44%_11%_with_39%_0%/39%_11%,line_to_95%_11%,curve_to_100%_22%_with_100%_11%,line_to_100%_93%,curve_to_95%_100%_with_100%_100%,line_to_5%_100%,curve_to_0%_93%_with_0%_100%,close)]">
          <div className="absolute inset-0 bg-linear-to-b from-white/25 to-black/35" />
        </div>

        <ul id={id} aria-label={name} className="absolute inset-0 transform-3d">
          {items.map((item, i) => {
            const d = i - middle;
            const Card = item.href ? "a" : "div";
            // Fanned along an arc above the folder; tucked in as a loose stack when closed.
            const fan = Math.min(1, 5 / items.length);
            const vars = {
              "--x": `calc(var(--w) * ${(d * 0.36 * fan).toFixed(3)})`,
              "--y": `calc(var(--w) * ${(-0.9 + d * d * 0.045 * fan).toFixed(3)})`,
              "--r": `${(d * 7 * fan).toFixed(2)}deg`,
              "--tx": `calc(var(--w) * ${(d * 0.035).toFixed(3)})`,
              "--ty": `calc(var(--w) * ${(-0.13 + Math.abs(d) * 0.02).toFixed(3)})`,
              "--tr": `${(d * 2.6).toFixed(2)}deg`,
              transitionDelay: open ? `${i * 45}ms` : `${(items.length - 1 - i) * 25}ms`,
              zIndex: i,
            } as React.CSSProperties;
            return (
              <li
                key={item.src + i}
                style={vars}
                inert={!open}
                className={cn(
                  "absolute top-[8%] left-[28%] aspect-4/5 w-[44%] transition-transform duration-700 ease-(--spring) will-change-transform motion-reduce:transition-none",
                  "[transform:translate3d(var(--tx),var(--ty),0)_rotate(var(--tr))]",
                  // Peek out when someone points at the folder.
                  "group-has-[[aria-expanded=false]:hover]/folder:[transform:translate3d(calc(var(--tx)*1.7),calc(var(--ty)*1.75),0)_rotate(calc(var(--tr)*1.8))] group-has-[[aria-expanded=false]:focus-visible]/folder:[transform:translate3d(calc(var(--tx)*1.7),calc(var(--ty)*1.75),0)_rotate(calc(var(--tr)*1.8))]",
                  "group-data-open/folder:[transform:translate3d(var(--x),var(--y),60px)_rotate(var(--r))]",
                  "hover:z-20! focus-within:z-20!",
                )}
              >
                <Card
                  {...(item.href ? { href: item.href } : {})}
                  className="group/card relative block size-full overflow-hidden rounded-[calc(var(--radius)*0.6)] bg-surface-2 shadow-[0_18px_36px_-14px_rgb(0_0_0/0.5)] ring-1 ring-black/10 transition-transform duration-300 ease-out hover:-translate-y-3 hover:scale-106 focus-visible:-translate-y-3 focus-visible:scale-106 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent motion-reduce:transition-none"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.src} alt={item.alt} draggable={false} className="size-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-3 pt-8 pb-2.5 text-sm font-medium text-white opacity-0 transition-opacity duration-300 group-data-open/folder:opacity-100 motion-reduce:transition-none">
                    {item.title}
                  </span>
                </Card>
              </li>
            );
          })}
        </ul>

        {/* The glass front, hinged along its bottom edge. */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className={cn(
            "absolute inset-x-0 bottom-0 h-[74%] origin-bottom cursor-pointer rounded-[1.1rem] border border-white/45 bg-accent/35 text-left text-white backdrop-blur-md backdrop-saturate-150",
            "bg-[linear-gradient(160deg,rgb(255_255_255/0.42),rgb(255_255_255/0.08)_42%,rgb(0_0_0/0.12))] shadow-[inset_0_1px_0_rgb(255_255_255/0.65),inset_0_-14px_26px_-14px_rgb(255_255_255/0.4),0_16px_34px_-18px_rgb(0_0_0/0.55)]",
            "transition-transform duration-700 ease-(--spring) will-change-transform hover:[transform:rotateX(-14deg)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent motion-reduce:transition-none",
            "data-open:[transform:rotateX(-42deg)]",
          )}
          data-open={open || undefined}
        >
          {/* A dark strip keeps the words readable whatever shows through the glass. */}
          <span className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-3 rounded-[0.7rem] bg-black/65 px-3.5 py-2.5">
            <span className="min-w-0">
              <span className="block truncate font-medium">{name}</span>
              {detail && <span className="block truncate text-xs text-white/85">{detail}</span>}
            </span>
            <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} className={cn("size-4 shrink-0 transition-transform duration-300 motion-reduce:transition-none", open && "rotate-180")}>
              <path d="M3.5 10 8 5.5l4.5 4.5" />
            </svg>
          </span>
        </button>
      </div>
    </div>
  );
}
