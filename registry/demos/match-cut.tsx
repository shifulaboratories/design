import { MatchCut } from "@/components/ui/match-cut";

export default function MatchCutDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.345"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <MatchCut
        acts={[
          { shape: "orange", title: "Seven, more or less", text: "Breakfast is whatever is ripe. Scroll to start the day." },
          { shape: "record", title: "Side A before email", text: "The first hour belongs to nobody but you." },
          { shape: "wheel", title: "The long way in", text: "Along the canal, past the good bakery." },
          { shape: "clock", title: "Out by five", text: "We plan the work so that it ends." },
          {
            shape: "moon",
            title: "And the rest is yours",
            text: "We are hiring two designers who like their evenings.",
            actions: (
              <a href="#" className="rounded-pill bg-white px-5 py-2.5 text-sm font-medium text-black outline-offset-2 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-white motion-reduce:bg-primary motion-reduce:text-primary-foreground">
                Read the job posts
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
