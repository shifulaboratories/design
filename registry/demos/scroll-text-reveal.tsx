import { ArrowDown } from "lucide-react";
import { ScrollTextReveal } from "@/components/ui/scroll-text-reveal";

export default function ScrollTextRevealDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.5"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <ScrollTextReveal text="Good tools disappear. You stop thinking about the software and get back to the work you started the business to do." />
    </div>
  );
}
