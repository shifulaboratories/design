import { ExplodedLayers } from "@/components/ui/exploded-layers";

const bars = [38, 62, 45, 80, 58, 92, 70];

export default function ExplodedLayersDemo() {
  return (
    <div className="w-full max-w-3xl">
      <ExplodedLayers
        layers={[
          {
            label: "Data",
            detail: "Every order, synced each minute",
            content: (
              <div className="size-full bg-foreground p-4">
                <div className="size-full bg-[radial-gradient(circle,var(--background)_1px,transparent_1.6px)] bg-size-[14px_14px] opacity-60" />
              </div>
            ),
          },
          {
            label: "Rules",
            detail: "What counts as late, and who hears about it",
            content: (
              <div className="flex size-full items-center justify-center bg-accent text-accent-foreground">
                <svg viewBox="0 0 120 80" className="w-3/4 fill-none stroke-current" strokeWidth="2">
                  <path d="M20 40h22m0 0c14 0 10-22 24-22h14M42 40c14 0 10 22 24 22h14" />
                  <circle cx="16" cy="40" r="6" className="fill-current" />
                  <rect x="80" y="10" width="26" height="16" rx="4" />
                  <rect x="80" y="54" width="26" height="16" rx="4" />
                </svg>
              </div>
            ),
          },
          {
            label: "Charts",
            detail: "Drawn from the rules, not by hand",
            content: (
              <div className="flex size-full items-end gap-2 bg-background p-5">
                {bars.map((h, i) => (
                  <span key={i} className="flex-1 rounded-t-sm bg-accent" style={{ height: `${h}%`, opacity: 0.35 + i * 0.1 }} />
                ))}
              </div>
            ),
          },
          {
            label: "Interface",
            detail: "The one screen your team opens",
            content: (
              <div className="flex size-full flex-col gap-3 bg-surface p-4">
                <div className="flex items-center gap-2">
                  <span className="size-5 rounded-full bg-accent" />
                  <span className="h-2 w-16 rounded-full bg-foreground/70" />
                  <span className="ml-auto h-4 w-10 rounded-full bg-foreground/15" />
                </div>
                <div className="grid flex-1 grid-cols-3 gap-2">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="rounded-md bg-foreground/8" />
                  ))}
                </div>
                <span className="h-2 w-3/4 rounded-full bg-foreground/20" />
                <span className="h-2 w-1/2 rounded-full bg-foreground/20" />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
