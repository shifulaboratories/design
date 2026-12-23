import { ArrowDown } from "lucide-react";
import { GiantFooter } from "@/components/ui/giant-footer";

export default function GiantFooterDemo() {
  return (
    // A 640px window to scroll in. On a real page, drop this wrapper.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll down to the footer"
      data-thumb-scroll="1"
      className="h-[640px] overflow-x-hidden overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <div className="flex h-[420px] items-center justify-center gap-2 bg-surface-2 text-sm text-foreground motion-reduce:hidden">
        Scroll to the end of the page <ArrowDown aria-hidden className="size-4" />
      </div>
      <GiantFooter
        word="Meridian"
        headline="Bring us the messy one."
        cta={{ label: "Start a project", href: "#" }}
        columns={[
          { title: "Studio", links: [{ label: "Work", href: "#" }, { label: "Services", href: "#" }, { label: "About", href: "#" }] },
          { title: "Follow", links: [{ label: "Instagram", href: "#" }, { label: "LinkedIn", href: "#" }, { label: "Dribbble", href: "#" }] },
        ]}
        note="© 2026 Meridian Studio. Made in Lisbon."
      />
    </div>
  );
}
