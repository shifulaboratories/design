import { ArrowDown, MapPinned, MessageCircle, Rocket, Wrench } from "lucide-react";
import { DrawnPath } from "@/components/ui/drawn-path";

export default function DrawnPathDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.55"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <DrawnPath
        steps={[
          { icon: <MessageCircle />, title: "Talk", description: "Half an hour on what slows your team down and what it costs you." },
          { icon: <MapPinned />, title: "Plan", description: "One page with the fix, a fixed price and a date." },
          { icon: <Wrench />, title: "Build", description: "You see working software every week, not a slide about it." },
          { icon: <Rocket />, title: "Launch", description: "We move your data, train the team and stay close for a month." },
        ]}
      />
      <div className="h-56" />
    </div>
  );
}
