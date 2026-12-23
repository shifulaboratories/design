import { ArrowDown } from "lucide-react";
import { StickyCardStack } from "@/components/ui/sticky-card-stack";

function Rings() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {[88, 66, 44, 22].map((size, i) => (
        <span key={size} className="absolute aspect-square rounded-full bg-accent" style={{ width: `${size}%`, opacity: 0.14 + i * 0.2 }} />
      ))}
    </div>
  );
}

function Bars() {
  return (
    <div className="absolute inset-0 flex items-end gap-3 px-8 pt-10">
      {[38, 56, 47, 72, 64, 90].map((h, i) => (
        <span key={h} className="flex-1 rounded-t-lg bg-accent" style={{ height: `${h}%`, opacity: 0.3 + i * 0.14 }} />
      ))}
    </div>
  );
}

function Tiles() {
  return (
    <div className="absolute inset-0 grid -rotate-12 scale-125 grid-cols-4 gap-3">
      {Array.from({ length: 20 }, (_, i) => (
        <span key={i} className="rounded-lg bg-accent" style={{ opacity: 0.15 + ((i * 7) % 10) * 0.08 }} />
      ))}
    </div>
  );
}

export default function StickyCardStackDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.42"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <StickyCardStack
        items={[
          { title: "Catch every lead", description: "Calls, forms and messages land in one inbox, sorted by who has waited longest.", media: <Rings /> },
          { title: "Quote the same day", description: "Prices fill in from your own rates. Send it from the driveway.", media: <Tiles /> },
          { title: "Watch the work pay", description: "See which jobs made money, while there is still time to do more of them.", media: <Bars /> },
        ]}
      />
    </div>
  );
}
