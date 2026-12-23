import { ExplodedChip } from "@/components/ui/exploded-chip";

export default function ExplodedChipDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to take the chip apart"
      data-thumb-scroll="0.86"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <ExplodedChip
        title="Scroll to see what makes it fast"
        layers={[
          { title: "Lid", detail: "Pulls heat away from 64 busy cores" },
          { title: "Cores and memory", detail: "Side by side, so nothing waits" },
          { title: "Bridge", detail: "Carries nine lanes between them" },
          { title: "Board", detail: "Steady power on every edge" },
          { title: "Contacts", detail: "196 gold points, zero solder" },
        ]}
      />
    </div>
  );
}
