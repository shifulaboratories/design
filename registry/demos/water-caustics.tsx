import { Button } from "@/components/ui/button";
import { WaterCaustics } from "@/components/ui/water-caustics";

export default function WaterCausticsDemo() {
  return (
    <WaterCaustics className="min-h-[34rem]">
      <div className="flex max-w-xl flex-col items-center gap-5 text-center">
        <h3 className="display text-(length:--type-hero)">The water is lovely</h3>
        <p className="text-lg">Trail your cursor through it, or click to drop a stone.</p>
        <Button>Reserve a lane</Button>
      </div>
    </WaterCaustics>
  );
}
