import { ArrowDown } from "lucide-react";
import { Flywheel } from "@/components/ui/flywheel";

export default function FlywheelDemo() {
  return (
    // A 640px window to scroll in. On a real page, drop this wrapper and place the wheel anywhere.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to spin the wheel"
      data-thumb-scroll="0.7"
      className="relative h-[640px] w-full overflow-x-hidden overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <div className="h-[2400px] motion-reduce:h-auto">
        <div className="sticky top-0 mx-auto max-w-4xl px-4 pt-4 motion-reduce:static">
          <p className="mb-2 flex items-center justify-center gap-2 text-sm text-muted">
            Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
          </p>
          <Flywheel
            label="How the studio grows"
            stages={[
              { title: "Attract", description: "Free tools bring people in" },
              { title: "Win", description: "A fixed quote in one day" },
              { title: "Deliver", description: "Live in two weeks" },
              { title: "Refer", description: "Clients send the next one" },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
