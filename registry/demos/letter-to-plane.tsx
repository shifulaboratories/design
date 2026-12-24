import { LetterToPlane } from "@/components/ui/letter-to-plane";
import { buttonVariants } from "@/components/ui/button";

export default function LetterToPlaneDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.97"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <LetterToPlane
        letter={{
          greeting: "Dear stranger,",
          lines: ["Every Sunday we write down one thing we got wrong at work that week.", "It takes four minutes to read. Nobody tries to sell you a course.", "Would you like the next one?"],
          sign: "Ines and Tom",
        }}
        chapters={[
          { title: "One letter a week.", text: "Written by two people, by hand, mostly on trains." },
          { title: "Folded with care.", text: "Four creases. Scroll slowly and you could learn it." },
          {
            title: "And off it goes.",
            text: "It lands on Sunday at nine, wherever you are.",
            actions: (
              <a href="#" className={buttonVariants()}>
                Send me one
              </a>
            ),
          },
        ]}
      />
    </div>
  );
}
