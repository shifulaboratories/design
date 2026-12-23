import { EyeToGalaxy } from "@/components/ui/eye-to-galaxy";

export default function EyeToGalaxyDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.86"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <EyeToGalaxy
        chapters={[
          { title: "It has seen you.", text: "Go on, look back. Scroll to get closer." },
          { title: "Closer than that.", text: "Two million fibres, and no two eyes wind them the same way." },
          {
            title: "There it is.",
            text: "A telescope for the back garden that finds its own way around the sky.",
            actions: (
              <a href="#" className="rounded-pill bg-white px-5 py-2.5 text-sm font-medium text-black outline-offset-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-white">
                Reserve one
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
