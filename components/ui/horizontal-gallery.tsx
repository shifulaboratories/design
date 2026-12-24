"use client";
/**
 * HorizontalGallery: scrolling down slides a row of panels sideways, each turning in perspective as it passes the centre.
 *
 * Use when: showing projects, photos or product shots as a guided tour that people take one at a time.
 *
 * Usage:
 * ```tsx
 * <HorizontalGallery
 *   title="Selected work"
 *   items={[
 *     { title: "Harbour House", caption: "Website and booking", media: <img src="/harbour.jpg" alt="" />, href: "/work/harbour" },
 *     { title: "Field Notes", caption: "Brand and shop", media: <img src="/field.jpg" alt="" /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type GalleryPanel = {
  title: string;
  caption?: string;
  /** Picture or UI that fills the panel. */
  media: React.ReactNode;
  /** Makes the panel a link. */
  href?: string;
};

export type HorizontalGalleryProps = {
  title?: string;
  items: GalleryPanel[];
  className?: string;
};

export function HorizontalGallery({ title, items, className }: HorizontalGalleryProps) {
  const ref = React.useRef<HTMLElement>(null);
  const scrollTo = useScrollScene(ref, { rest: 0 });
  const last = Math.max(1, items.length - 1);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--n": last } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*(1+var(--n)*0.6))] motion-reduce:h-auto", className)}
    >
      <div className="@container sticky top-0 flex h-[var(--scroll-view,100svh)] flex-col justify-center gap-6 overflow-clip motion-reduce:static motion-reduce:h-auto motion-reduce:py-12">
        {title && <h2 className="display px-5 text-center text-(length:--type-heading)">{title}</h2>}
        {/* The slider moves the row by its own width less one screen, so the last panel ends centred. */}
        <div
          role="group"
          aria-label={title ?? "Gallery"}
          tabIndex={0}
          className="perspective-[1100px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:overflow-x-auto"
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
            const now = Number(ref.current?.style.getPropertyValue("--p") ?? 0) * last;
            const next = e.key === "ArrowRight" ? Math.floor(now + 0.05) + 1 : Math.ceil(now - 0.05) - 1;
            scrollTo(Math.min(1, Math.max(0, next / last)));
          }}
        >
          <ul
            style={{ transform: "translateX(calc(var(--p) * (100cqw - 100%)))" }}
            className="flex w-max gap-12 px-[calc(50cqw-var(--w)/2)] [--w:min(26rem,72cqw)] transform-3d will-change-transform motion-reduce:transform-none! motion-reduce:px-5"
          >
            {items.map((item, i) => {
              const body = (
                <>
                  <div className="relative aspect-4/3 overflow-hidden rounded-ui border border-border bg-surface-2 shadow-ui">{item.media}</div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-medium">{item.title}</h3>
                    {item.caption && <p className="text-sm text-muted">{item.caption}</p>}
                  </div>
                </>
              );
              return (
                <li
                  key={item.title}
                  style={
                    {
                      // Panels from the centre: negative on the left, positive on the right.
                      "--d": `clamp(-2, ${i} - var(--p) * ${last}, 2)`,
                      transform:
                        "translateZ(calc(max(var(--d), var(--d) * -1) * -140px)) rotateY(calc(var(--d) * -24deg))",
                    } as React.CSSProperties
                  }
                  className="w-(--w) shrink-0 motion-reduce:transform-none!"
                >
                  {item.href ? (
                    <a
                      href={item.href}
                      onFocus={() => scrollTo(i / last)}
                      className="flex flex-col gap-3 rounded-ui focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="flex flex-col gap-3">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
