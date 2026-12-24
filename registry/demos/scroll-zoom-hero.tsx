import { ScrollZoomHero } from "@/components/ui/scroll-zoom-hero";
import { buttonVariants } from "@/components/ui/button";

const columns = [
  { name: "New", jobs: ["Roof repair", "Boiler service", "Kitchen quote", "Window seals", "Damp survey"] },
  { name: "Booked", jobs: ["Loft insulation", "Rewire, 3 bed", "Porch roof", "New shower"] },
  { name: "On site", jobs: ["Bathroom refit", "Garden wall", "Solar panels", "Driveway"] },
  { name: "Paid", jobs: ["New gutters", "Fence, 40m", "Flat roof", "Tiling", "Stair rail"] },
];

function JobBoard() {
  return (
    <div role="img" aria-label="Job board with four columns" className="@container flex size-full flex-col gap-4 bg-surface-2 p-(--space-card)">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">This week</p>
          <p className="display text-3xl tabular-nums">$84,200</p>
        </div>
        <div className="flex h-12 items-end gap-1">
          {[30, 46, 38, 62, 54, 78, 100].map((h) => (
            <span key={h} className="w-2.5 rounded-t-sm bg-accent" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-3 @2xl:grid-cols-4">
        {columns.map((c) => (
          <div key={c.name} className="flex flex-col gap-2 rounded-ui bg-background p-3">
            <p className="text-sm font-medium">{c.name}</p>
            {c.jobs.map((job) => (
              <div key={job} className="rounded-[calc(var(--radius)*0.6)] border border-border bg-surface p-3 text-sm shadow-ui">
                {job}
                <span className="mt-2 block h-1.5 w-2/3 rounded-full bg-surface-2" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ScrollZoomHeroDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.05"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <ScrollZoomHero
        title="See every job at once."
        description="Quotes, crews and invoices on one board. Scroll to step inside."
        actions={
          <a href="#" className={buttonVariants()}>
            Book a demo
          </a>
        }
        media={<JobBoard />}
      />
    </div>
  );
}
