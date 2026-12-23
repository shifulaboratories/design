import { ArrowRight, ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Magnetic, MagneticButton } from "@/components/ui/magnetic-button";

export default function MagneticButtonDemo() {
  return (
    <div className="flex flex-col items-center gap-8 py-10">
      <div className="flex flex-wrap items-center justify-center gap-14">
        <MagneticButton size="lg">
          Start a project <ArrowRight className="size-4" />
        </MagneticButton>
        <Magnetic strength={0.5} reach={36}>
          <a
            href="#work"
            aria-label="Open the case study"
            className={buttonVariants({ variant: "accent", className: "size-14 rounded-full p-0" })}
          >
            <ArrowUpRight className="size-5" />
          </a>
        </Magnetic>
      </div>
      <p className="text-sm text-muted">Move your cursor near a button.</p>
    </div>
  );
}
