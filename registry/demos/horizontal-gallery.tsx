import { ArrowDown } from "lucide-react";
import { HorizontalGallery } from "@/components/ui/horizontal-gallery";

/** Stand-in artwork. Use your own photos. */
function Poster({ turn, shape }: { turn: number; shape: "circle" | "arch" | "stripes" }) {
  return (
    <div
      className="absolute inset-0"
      style={{ background: `linear-gradient(${turn}deg, color-mix(in oklab, var(--accent) 35%, var(--surface-2)), var(--accent))` }}
    >
      {shape === "circle" && <span className="absolute top-1/4 left-1/3 aspect-square w-2/3 rounded-full bg-background/70" />}
      {shape === "arch" && <span className="absolute bottom-0 left-1/4 h-3/4 w-1/2 rounded-t-full bg-background/70" />}
      {shape === "stripes" && (
        <span className="absolute inset-0 flex -rotate-12 scale-150 justify-around">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="w-[8%] bg-background/70" />
          ))}
        </span>
      )}
    </div>
  );
}

export default function HorizontalGalleryDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.53"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <HorizontalGallery
        title="Selected work"
        items={[
          { title: "Harbour House", caption: "Booking site", href: "#", media: <Poster turn={20} shape="arch" /> },
          { title: "Field Notes", caption: "Online shop", href: "#", media: <Poster turn={140} shape="circle" /> },
          { title: "Northwind", caption: "CRM", href: "#", media: <Poster turn={250} shape="stripes" /> },
          { title: "Juniper Clinic", caption: "Client portal", href: "#", media: <Poster turn={70} shape="circle" /> },
          { title: "Alder & Co", caption: "Automation", href: "#", media: <Poster turn={310} shape="arch" /> },
        ]}
      />
    </div>
  );
}
