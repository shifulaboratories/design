import { PortalHero } from "@/components/ui/portal-hero";
import { buttonVariants } from "@/components/ui/button";

export default function PortalHeroDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.12"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <PortalHero
        title="Come on through."
        description="The new house opens on 4 May. Scroll to walk in early."
        beyond={
          // eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy
          <img src="/heroes/terrace.webp" alt="White terrace with arches and stepping stones across still water" className="size-full object-cover" />
        }
      >
        <div className="flex max-w-6xl flex-col gap-5 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <h3 className="display max-w-xl text-(length:--type-title) text-balance">Eleven rooms, all facing the water.</h3>
          <a href="#" className={buttonVariants()}>
            Ask for a room
          </a>
        </div>
      </PortalHero>
    </div>
  );
}
