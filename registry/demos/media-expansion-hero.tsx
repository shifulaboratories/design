import { MediaExpansionHero } from "@/components/ui/media-expansion-hero";
import { buttonVariants } from "@/components/ui/button";

export default function MediaExpansionHeroDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.12"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <MediaExpansionHero
        before="Always in"
        after="motion"
        poster="/heroes/columns.webp"
        video="/heroes/columns.mp4"
        alt="A field of white and orange columns rising and falling in a wave"
        description="Kinetic installations for lobbies, stores and stages."
        actions={
          <a href="#" className={buttonVariants()}>
            Book a visit
          </a>
        }
      >
        <div className="flex max-w-6xl flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <h3 className="display max-w-xl text-(length:--type-title) text-balance">196 columns, one slow wave.</h3>
          <p className="max-w-sm leading-relaxed">Each column has its own motor and listens to the four around it. No two hours look the same.</p>
        </div>
      </MediaExpansionHero>
    </div>
  );
}
