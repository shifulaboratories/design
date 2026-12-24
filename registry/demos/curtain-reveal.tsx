import { CurtainReveal } from "@/components/ui/curtain-reveal";
import { buttonVariants } from "@/components/ui/button";

export default function CurtainRevealDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.5"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <CurtainReveal
        cover={
          <>
            <h2 className="display max-w-2xl text-(length:--type-hero) text-balance">Paperwork had a good run.</h2>
            <p className="mt-6">Scroll inside this frame</p>
          </>
        }
      >
        <div className="flex max-w-xl flex-col items-center gap-5 text-center">
          <h2 className="display text-(length:--type-hero) text-balance">Now it does itself.</h2>
          <p className="leading-relaxed text-muted">Invoices, reminders and reports go out on time, and you get your evenings back.</p>
          <a href="#" className={buttonVariants()}>
            See how it works
          </a>
        </div>
      </CurtainReveal>
    </div>
  );
}
