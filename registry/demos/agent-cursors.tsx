"use client";

import * as React from "react";
import { ImageIcon, Star } from "lucide-react";
import { AgentCursors, type AgentAct, type WorkingAgent } from "@/components/ui/agent-cursors";
import { cn } from "@/lib/utils";

const agents: WorkingAgent[] = [
  {
    id: "writer",
    name: "Writer",
    steps: [
      { to: "headline", type: "Wake up to the lake.", say: "Short and calm" },
      { to: "intro", type: "Six cabins, one jetty and no signal. Two hours from the city.", say: "Say what it is" },
      { to: "button", type: "Book a cabin", say: "One clear action" },
    ],
  },
  {
    id: "designer",
    name: "Designer",
    steps: [
      { to: "picture", click: true, wait: 0.7, say: "Sunset sells it" },
      { to: "badge", dragTo: "corner", wait: 0.3, say: "This belongs on the photo" },
      { to: "button", click: true, wait: 2.2, say: "Make it stand out" },
    ],
  },
  {
    id: "analyst",
    name: "Analyst",
    steps: [
      { to: "stat-1", type: "4.9", wait: 1.2, say: "From 312 reviews" },
      { to: "stat-2", type: "92%", say: "They come back" },
      { to: "stat-3", type: "2 h", say: "By car, no traffic" },
    ],
  },
];

const blank = { headline: "", intro: "", button: "", "stat-1": "", "stat-2": "", "stat-3": "", picture: false, badge: false, bold: false };

export default function AgentCursorsDemo() {
  const [page, setPage] = React.useState(blank);
  const act = ({ to, kind, value }: AgentAct) =>
    setPage((p) => (kind === "type" ? { ...p, [to]: value } : kind === "drop" ? { ...p, badge: true } : to === "button" ? { ...p, bold: true } : { ...p, [to]: true }));
  const badge = (
    <span data-agent-target="badge" className="relative z-10 inline-flex w-max items-center gap-1.5 rounded-pill bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground shadow-ui">
      <Star aria-hidden className="size-3.5 fill-current" />
      Guest favourite
    </span>
  );
  return (
    <div className="@container w-full max-w-4xl">
      <AgentCursors agents={agents} onAct={act} onReset={() => setPage(blank)}>
        <div className="grid gap-6 rounded-ui border border-border bg-surface p-5 shadow-ui @2xl:grid-cols-2 @2xl:p-7">
          <div className="flex min-w-0 flex-col items-start gap-4">
            <div className="h-8">{!page.badge && badge}</div>
            <h3 data-agent-target="headline" className={cn("display min-h-[2.1em] w-full rounded-[calc(var(--radius)*0.6)] text-4xl @2xl:text-5xl", !page.headline && "bg-surface-2")}>
              {page.headline}
            </h3>
            <p data-agent-target="intro" className={cn("min-h-14 w-full rounded-[calc(var(--radius)*0.6)] leading-relaxed text-muted", !page.intro && "bg-surface-2")}>
              {page.intro}
            </p>
            <button
              type="button"
              data-agent-target="button"
              className={cn(
                "h-12 min-w-36 rounded-control border px-6 font-medium transition-colors motion-reduce:transition-none duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                page.bold ? "border-transparent bg-accent text-accent-foreground" : "border-dashed border-border bg-surface",
              )}
            >
              {page.button || <span className="sr-only">Button without words yet</span>}
            </button>
          </div>
          <div data-agent-target="picture" className="relative aspect-[4/3] overflow-hidden rounded-[calc(var(--radius)*0.8)] bg-surface-2 @2xl:aspect-auto">
            <ImageIcon aria-hidden className="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-muted" />
            {/* eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the demo portable */}
            <img
              src="/art/lake-autumn.webp"
              alt="A cabin by a lake at sunset"
              className={cn("absolute inset-0 size-full object-cover transition-[clip-path,scale] duration-700 ease-out motion-reduce:transition-none", page.picture ? "[clip-path:circle(120%_at_62%_66%)]" : "scale-110 [clip-path:circle(0%_at_62%_66%)]")}
            />
            <div data-agent-target="corner" className="absolute top-3 left-3 h-8 w-38">{page.badge && badge}</div>
          </div>
          <dl className="grid grid-cols-3 gap-3 @2xl:col-span-2">
            {(["Guest rating", "Return visits", "From the city"] as const).map((label, i) => {
              const key = `stat-${i + 1}` as "stat-1" | "stat-2" | "stat-3";
              return (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="mt-1 text-sm text-muted">{label}</dt>
                  <dd data-agent-target={key} className={cn("display h-9 w-20 rounded-[calc(var(--radius)*0.5)] text-3xl tabular-nums", !page[key] && "bg-surface-2")}>{page[key]}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </AgentCursors>
    </div>
  );
}
