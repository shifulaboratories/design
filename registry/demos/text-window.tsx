import { TextWindow } from "@/components/ui/text-window";
import { buttonVariants } from "@/components/ui/button";

export default function TextWindowDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <TextWindow
        text="Beyond"
        description="Scroll to step through the letters."
        media={
          // eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy
          <img src="/heroes/valley.webp" alt="Stone arches standing in orange dunes at dusk" className="size-full object-cover" />
        }
      >
        <div className="flex max-w-6xl flex-col gap-5 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <h3 className="display max-w-xl text-(length:--type-title) text-balance">Six days, no signal, better ideas.</h3>
          <a href="#" className={buttonVariants()}>
            See the next trip
          </a>
        </div>
      </TextWindow>
    </div>
  );
}
