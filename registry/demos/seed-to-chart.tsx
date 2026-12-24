import { SeedToChart } from "@/components/ui/seed-to-chart";
import { buttonVariants } from "@/components/ui/button";

export default function SeedToChartDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.56"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <SeedToChart
        data={[
          { label: "2021", value: 12 },
          { label: "2022", value: 23 },
          { label: "2023", value: 38 },
          { label: "2024", value: 61 },
          { label: "2025", value: 94 },
        ]}
        format={(value) => `${value}k`}
        chapters={[
          { title: "We planted it in 2021.", text: "One seed fund, two acres and no idea how much it would rain." },
          { title: "Then we waited, mostly.", text: "Pruned a little. Kept the goats out. Gave it five summers." },
          {
            title: "This is the harvest.",
            text: "Trees in the ground each year, across nine valleys.",
            actions: (
              <a href="#" className={buttonVariants()}>
                Read the report
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
