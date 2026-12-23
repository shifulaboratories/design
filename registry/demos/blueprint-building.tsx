import { BlueprintBuilding } from "@/components/ui/blueprint-building";

export default function BlueprintBuildingDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.68"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <BlueprintBuilding
        floors={8}
        chapters={[
          { title: "Every room starts as a line.", text: "Scroll to put the pen to paper." },
          { title: "Then it stands up.", text: "Eight storeys, one crew, and a site office with decent coffee." },
          { title: "The details move in.", text: "Oak fins, a planted roof and ten trees that were here before us." },
          {
            title: "And then you do.",
            text: "Mill Yard, 62 homes. The first keys go out in March.",
            actions: (
              <a href="#" className="rounded-pill bg-white px-5 py-2.5 text-sm font-medium text-black outline-offset-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-white motion-reduce:bg-primary motion-reduce:text-primary-foreground">
                See what is left
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
