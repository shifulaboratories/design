import { Button } from "@/components/ui/button";
import { SilkGradient } from "@/components/ui/silk-gradient";

export default function SilkGradientDemo() {
  return (
    <SilkGradient className="min-h-[34rem]">
      <div className="flex max-w-xl flex-col items-center gap-5 text-center">
        <h3 className="display text-(length:--type-hero)">Soft launch, strong finish</h3>
        <p className="text-lg">Move across the cloth to press it. Click to send a ripple.</p>
        <Button>Book a fitting</Button>
      </div>
    </SilkGradient>
  );
}
