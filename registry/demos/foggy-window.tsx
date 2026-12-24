import { buttonVariants } from "@/components/ui/button";
import { FoggyWindow } from "@/components/ui/foggy-window";

export default function FoggyWindowDemo() {
  return (
    <FoggyWindow src="/art/tide-w.webp" alt="A pale moon rising over a dark sea" message="stay in" className="min-h-[34rem] rounded-none!">
      <div className="flex max-w-xs flex-col items-start gap-3 rounded-ui bg-surface p-5 text-foreground shadow-ui">
        <p className="leading-relaxed">Four cabins, one bay and no signal. Wipe the glass to look outside.</p>
        <a href="#" className={buttonVariants()}>
          Book a cabin
        </a>
      </div>
    </FoggyWindow>
  );
}
