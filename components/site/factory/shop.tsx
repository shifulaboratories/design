import * as React from "react";
import { BarChart } from "@/components/ui/bar-chart";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { cn } from "@/lib/utils";

const card = "min-h-0 min-w-0 overflow-hidden rounded-ui border border-border bg-surface shadow-ui";

/**
 * The website the factory makes, from five parts of the library. Every part is its own grid cell marked
 * `data-part`, in the order the belt brings them. It sizes itself from its container.
 */
export function Shop() {
  const picture = (src: string, className?: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer
    <img src={src} alt="" decoding="async" className={cn("size-full object-cover", className)} />
  );
  return (
    <div className="flex h-full flex-col gap-2 p-2 md:gap-3 md:p-3">
      <div data-nav className="flex h-7 shrink-0 items-center justify-between px-2 text-sm md:h-9">
        <span className="font-semibold tracking-tight">Halo Gallery</span>
        <span className="flex gap-4 text-xs text-muted">
          <span>Shows</span>
          <span>Shop</span>
          <span>Visit</span>
        </span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[1.35fr_1.25fr_1.25fr_0.7fr] gap-2 md:grid-cols-12 md:grid-rows-[1.6fr_1fr] md:gap-3">
        <section data-part className={cn(card, "col-span-2 flex flex-col items-start justify-center gap-2.5 px-4 md:col-span-7 md:gap-5 md:px-8")}>
          <p className="display text-[1.6rem] leading-none! text-balance md:text-5xl [@media(max-height:40rem)]:md:text-3xl">Good shapes, open late</p>
          <p className="text-sm text-muted [@media(max-height:46rem)]:max-md:hidden">New sculpture every Friday, until 11pm.</p>
          <span className={buttonVariants({ variant: "accent", size: "sm", className: "[@media(max-height:38rem)]:max-md:hidden" })}>Book a visit</span>
        </section>
        <section data-part className={cn(card, "md:col-span-5")}>{picture("/art/orbs.webp")}</section>
        <section data-part className="grid min-h-0 min-w-0 md:col-span-3">
          <StatCard label="Tickets left tonight" value="42" unit="of 120" progress={65} className="[@media(max-height:38rem)]:max-md:gap-1 [@media(max-height:38rem)]:max-md:p-2 min-h-0 justify-center overflow-hidden" />
        </section>
        <section data-part className="col-span-2 grid min-h-0 min-w-0 md:col-span-5">
          <BarChart
            title="Quietest times today"
            height={72}
            bars={[["10", 32], ["12", 58], ["14", 71], ["16", 64], ["18", 88], ["20", 46], ["22", 20]].map(([label, value]) => ({ label: `${label}:00`, value: Number(value) }))}
            highlight={6}
            className="min-h-0 justify-center overflow-hidden [@media(max-height:46rem)]:max-md:gap-1 [@media(max-height:46rem)]:max-md:p-2"
          />
        </section>
        <section data-part className={cn(card, "col-span-2 flex items-center gap-3 pr-3 md:col-span-4 md:gap-4 md:pr-5")}>
          <div className="aspect-square h-full shrink-0 md:aspect-[3/5] lg:aspect-[4/5]">{picture("/art/ring-s.webp")}</div>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-2 md:flex-col md:items-start md:gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">Loop, small</p>
              <p className="text-sm text-muted">$84</p>
            </div>
            <Badge tone="success" dot className="max-lg:hidden">In stock</Badge>
            <span className={buttonVariants({ size: "sm" })}>Add to bag</span>
          </div>
        </section>
      </div>
    </div>
  );
}
