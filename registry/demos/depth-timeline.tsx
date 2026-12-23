import { ArrowDown } from "lucide-react";
import { DepthTimeline } from "@/components/ui/depth-timeline";

export default function DepthTimelineDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.2"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <DepthTimeline
        items={[
          { date: "2019", title: "Two people, one van", description: "The first job was a leaking roof. We wrote the invoice on the back of the quote." },
          { date: "2021", title: "Ten crews", description: "The whiteboard ran out of room, so we built our own." },
          { date: "2023", title: "Every job on one board", description: "Quotes, crews and payments moved into the same place." },
          { date: "2025", title: "Open to everyone", description: "Other trades asked to use it. We said yes." },
          { date: "2026", title: "Forty thousand jobs", description: "And we still answer the phone ourselves." },
        ]}
      />
    </div>
  );
}
