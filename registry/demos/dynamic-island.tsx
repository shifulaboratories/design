"use client";

import * as React from "react";
import { Check, Phone, PhoneOff, Timer } from "lucide-react";
import { DynamicIsland, type IslandView } from "@/components/ui/dynamic-island";

const round = "grid size-11 place-items-center rounded-full transition-[scale] active:scale-90 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-background";

export default function DynamicIslandDemo() {
  const [view, setView] = React.useState("call");

  const views: IslandView[] = [
    { id: "idle", label: "Nothing happening", content: <div className="h-9 w-28" /> },
    {
      id: "timer",
      label: "Timer, 4 minutes 12 seconds left",
      content: (
        <div className="flex h-10 w-60 items-center justify-between px-4 text-sm font-medium tabular-nums">
          <Timer aria-hidden className="size-4" />
          04:12
        </div>
      ),
    },
    {
      id: "call",
      label: "Call from Ana Ruiz",
      content: (
        <div className="flex w-[min(21rem,100cqw)] flex-wrap items-center justify-end gap-2 p-3 @xs:gap-3 @xs:p-4">
          <span aria-hidden className="hidden size-12 shrink-0 place-items-center rounded-full bg-background @2xs:grid text-sm font-semibold text-foreground">
            AR
          </span>
          <div className="min-w-28 flex-1">
            <p className="truncate text-sm">Incoming call</p>
            <p className="truncate font-semibold">Ana Ruiz</p>
          </div>
          <button type="button" aria-label="Decline" onClick={() => setView("idle")} className={`${round} bg-danger text-background`}>
            <PhoneOff aria-hidden className="size-5" />
          </button>
          <button type="button" aria-label="Answer" onClick={() => setView("timer")} className={`${round} bg-success text-background`}>
            <Phone aria-hidden className="size-5" />
          </button>
        </div>
      ),
    },
    {
      id: "music",
      label: "Playing Night Swim by Ana Ruiz",
      content: (
        <div className="w-[min(20rem,100cqw)] p-5">
          <div className="flex items-center gap-4">
            <span aria-hidden className="size-14 rounded-xl bg-[radial-gradient(circle_at_30%_25%,#ffd36b,#ff5a1f_45%,#5a2a86)]" />
            <div className="flex-1">
              <p className="font-semibold">Night Swim</p>
              <p className="text-sm">Ana Ruiz</p>
            </div>
            <span aria-hidden className="flex h-6 items-center gap-[3px]">
              {[10, 20, 14, 24, 12].map((h, i) => (
                <span key={i} className="w-[3px] rounded-full bg-background" style={{ height: h }} />
              ))}
            </span>
          </div>
          <div aria-hidden className="mt-5 h-1.5 overflow-hidden rounded-full bg-background/25">
            <div className="h-full w-2/5 rounded-full bg-background" />
          </div>
        </div>
      ),
    },
    {
      id: "paid",
      label: "Payment received",
      content: (
        <div className="flex h-12 items-center gap-2.5 px-5 text-sm font-medium">
          <span aria-hidden className="grid size-5 place-items-center rounded-full bg-background text-foreground">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
          $240 received
        </div>
      ),
    },
  ];
  const names = { idle: "Idle", timer: "Timer", call: "Call", music: "Music", paid: "Payment" };

  return (
    <div className="flex h-80 w-full max-w-md flex-col items-center justify-between rounded-ui border border-border bg-surface-2 p-6">
      <DynamicIsland views={views} view={view} />
      <div role="group" aria-label="Show on the island" className="flex flex-wrap justify-center gap-2">
        {Object.entries(names).map(([id, name]) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className="rounded-pill border border-border bg-background px-3.5 py-1.5 text-sm transition-colors hover:border-foreground/40 aria-pressed:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
