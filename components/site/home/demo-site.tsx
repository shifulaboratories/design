"use client";

/** The website the liquid turns into, built from the library's own parts. `data-part` marks what rises out of the liquid. */
import * as React from "react";
import { BarChart } from "@/components/ui/bar-chart";
import { ThemeScope } from "@/components/site/preview-theme";
import type { Theme } from "@/lib/themes";
import { cn } from "@/lib/utils";

const week = [
  { label: "Mon", value: 182 }, { label: "Tue", value: 204 }, { label: "Wed", value: 261 }, { label: "Thu", value: 238 },
  { label: "Fri", value: 317 }, { label: "Sat", value: 389 }, { label: "Sun", value: 452 },
];

export type DemoSiteProps = { theme: Theme; title: string; text: string; image: string; children: React.ReactNode };

export function DemoSite({ theme, title, text, image, children }: DemoSiteProps) {
  return (
    <ThemeScope theme={theme} className="flex h-full flex-col gap-[clamp(0.75rem,2.4svh,1.75rem)] overflow-clip px-5 pt-[calc(3.5rem+1.6svh)] pb-[2.4svh] landscape:px-10">
      <div data-part className="flex shrink-0 items-center justify-between rounded-control border border-border bg-surface px-4 py-2.5 text-sm">
        <span className="font-semibold">Your name here</span>
        <span className="hidden gap-7 text-muted landscape:flex">
          <span>Work</span>
          <span>Prices</span>
          <span>About</span>
        </span>
        <span className="font-medium text-accent">Book a call</span>
      </div>
      <div className="grid min-h-0 flex-1 gap-[clamp(0.75rem,2.4svh,1.75rem)] portrait:grid-rows-[auto_minmax(0,1fr)] landscape:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] landscape:gap-10">
        <div className="flex flex-col items-start justify-center gap-[clamp(0.75rem,2svh,1.75rem)]">
          <h2 data-part className="display text-[clamp(2.5rem,min(6.4vw,13svh),6.5rem)]! leading-[0.98]! text-balance">
            {title}
          </h2>
          <p data-part className="max-w-md text-pretty text-muted md:text-lg">
            {text}
          </p>
          <div data-part className="w-fit max-w-full">
            {children}
          </div>
        </div>
        <div className="grid min-h-0 grid-cols-2 grid-rows-[minmax(0,1fr)_auto] gap-[clamp(0.75rem,1.8svh,1.25rem)]">
          <div data-part className={cn("relative min-h-0 overflow-hidden rounded-ui border border-border bg-surface")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
            <img src={image} alt="" width={1200} height={1200} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          </div>
          <div data-part className="flex min-h-0 flex-col justify-between overflow-hidden rounded-ui bg-accent p-4 text-accent-foreground landscape:p-6">
            <span className="text-sm font-medium">This week</span>
            <span>
              <span className="display block text-[clamp(2.25rem,min(4.4vw,8svh),4.5rem)]! leading-none! tabular-nums">2,043</span>
              <span className="mt-1 block text-sm">orders, up 18%</span>
            </span>
          </div>
          <div data-part inert className="col-span-2">
            <BarChart title="Orders each day" bars={week} height={110} className="[@media(max-height:620px)]:hidden" />
          </div>
        </div>
      </div>
    </ThemeScope>
  );
}
