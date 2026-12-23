import { TwoWayWords } from "@/components/ui/two-way-words";
import { buttonVariants } from "@/components/ui/button";

export default function TwoWayWordsDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.95"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <TwoWayWords
        words={["FAST", "SAFE"]}
        chapters={[
          { title: "Everyone says pick one.", text: "Ship quickly, or sleep at night. Scroll to walk around that idea." },
          { title: "Same thing, other side.", text: "Every change is tested and signed before it goes out." },
          {
            title: "It was both all along.",
            text: "Deploys in 40 seconds, with a rollback in four.",
            actions: (
              <a href="#" className={buttonVariants()}>
                Start free
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
