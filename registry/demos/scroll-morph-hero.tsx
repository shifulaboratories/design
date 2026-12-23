import { ScrollMorphHero } from "@/components/ui/scroll-morph-hero";
import { buttonVariants } from "@/components/ui/button";

const items = [
  "White columns with a few orange ones",
  "Three spheres on pink steps",
  "Orange sphere in a blue arcade",
  "Two linked rings, white and orange",
  "Red sphere over pink dunes",
  "Balanced stack in green and yellow",
  "Twisted blue tower",
  "White lattice sphere with an orange core",
  "Three spheres on green steps",
  "Red sphere in a pink arcade",
  "Two linked rings, blue and orange",
  "Orange sphere over blue dunes",
  "Balanced stack in orange and white",
  "Twisted pink tower",
  "Green lattice sphere with a yellow core",
  "Blue columns with a few orange ones",
].map((alt, i) => ({ src: `/heroes/art-${i + 1}.webp`, alt, href: "#" }));

export default function ScrollMorphHeroDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.42"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <ScrollMorphHero
        items={items}
        title="Good things come around"
        description="Scroll to bring the year together."
        endTitle="Sixteen pieces, one small studio"
        endDescription="Everything we made this year, from first sketch to final print."
        actions={
          <a href="#" className={buttonVariants()}>
            See all work
          </a>
        }
      />
    </div>
  );
}
