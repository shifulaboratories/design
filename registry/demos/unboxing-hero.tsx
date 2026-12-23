import { UnboxingHero } from "@/components/ui/unboxing-hero";
import { BatteryFull, CloudRain, Radio, Recycle } from "lucide-react";

export default function UnboxingHeroDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.3"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <UnboxingHero
        title="It came today."
        description="Scroll to cut the tape. Mind your fingers."
        print="Portable radio, 1 pc"
        product={
          // eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy
          <img src="/heroes/radio-cutout.webp" alt="Orange portable radio with a carrying handle" />
        }
        cards={[
          { icon: <BatteryFull />, title: "30 hours", text: "A long weekend on one charge." },
          { icon: <CloudRain />, title: "Rainproof", text: "Forget it on the lawn. It copes." },
          { icon: <Radio />, title: "One big dial", text: "Turn it. That is the manual." },
          { icon: <Recycle />, title: "No plastic", text: "This box is the whole wrapping." },
        ]}
      />
    </div>
  );
}
