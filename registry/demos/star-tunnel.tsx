import { StarTunnel } from "@/components/ui/star-tunnel";

const stops = [
  { title: "Scroll to fly", text: "The stars rush past as fast as you scroll." },
  { title: "Slow down", text: "Stop, and the tunnel drifts on its own." },
  { title: "You made it", text: "Scroll back up to fly in reverse." },
];

/** The tunnel stays put while a scrolling box moves the story over it. On a real page, the page itself scrolls. */
export default function StarTunnelDemo() {
  return (
    <div tabIndex={0} role="region" aria-label="Star tunnel story" className="@container relative h-[32rem] snap-y snap-proximity overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
      <div className="sticky top-0 h-[32rem]">
        <StarTunnel className="h-full rounded-none" />
      </div>
      <div className="pointer-events-none relative -mt-[32rem]">
        {stops.map((s) => (
          <div key={s.title} className="flex h-[32rem] snap-center flex-col items-center justify-center gap-3 px-6 text-center">
            <h3 className="display text-(length:--type-title)">{s.title}</h3>
            <p className="text-muted">{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
