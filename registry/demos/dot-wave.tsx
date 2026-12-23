import { DotWave } from "@/components/ui/dot-wave";
import { buttonVariants } from "@/components/ui/button";

export default function DotWaveDemo() {
  return (
    <DotWave className="min-h-[680px] cursor-pointer">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-5 pt-16 text-center">
        <h2 className="display text-(length:--type-hero) text-balance">One change, felt everywhere</h2>
        <p className="max-w-md text-base text-muted">Update a price once and every quote, invoice and listing follows. Click anywhere to see it.</p>
        <a href="#start" className={buttonVariants({ size: "lg" })}>
          Try it with your data
        </a>
      </div>
    </DotWave>
  );
}
