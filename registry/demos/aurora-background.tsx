import { AuroraBackground } from "@/components/ui/aurora-background";
import { buttonVariants } from "@/components/ui/button";

export default function AuroraBackgroundDemo() {
  return (
    <AuroraBackground className="grid min-h-[680px] place-items-center">
      <div className="flex max-w-3xl flex-col items-center gap-6 px-5 py-16 text-center">
        <h2 className="display text-(length:--type-hero) text-balance">Work that runs while you sleep</h2>
        <p className="max-w-lg text-(length:--type-lead) text-foreground">
          Atlas watches your inbox, books and calendar overnight and leaves you three things to approve.
        </p>
        <a href="#start" className={buttonVariants({ size: "lg" })}>
          Start free
        </a>
      </div>
    </AuroraBackground>
  );
}
