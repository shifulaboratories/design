import { BulbToPlanet } from "@/components/ui/bulb-to-planet";

export default function BulbToPlanetDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.5"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <BulbToPlanet
        chapters={[
          { title: "It starts as a bright idea.", text: "Usually around 2 am, with nobody else awake. Scroll to switch it on." },
          { title: "Then it leaves the ground.", text: "We bring the first cheque, the first hires and a hand on the rope." },
          {
            title: "Next thing, it has a moon.",
            text: "Forty-one companies so far. Nine of them pull their own weather.",
            actions: (
              <a href="#" className="rounded-pill bg-white px-5 py-2.5 text-sm font-medium text-black outline-offset-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-white">
                Pitch us yours
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
