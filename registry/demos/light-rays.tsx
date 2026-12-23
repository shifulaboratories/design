import { Button } from "@/components/ui/button";
import { LightRays } from "@/components/ui/light-rays";

export default function LightRaysDemo() {
  return (
    <LightRays className="min-h-[34rem]">
      <div className="flex max-w-xl flex-col items-center gap-5 text-center">
        <h3 className="display text-5xl md:text-7xl">Step into the light</h3>
        <p className="text-lg">One stage, twelve speakers, and nowhere to hide.</p>
        <Button>Get a seat</Button>
      </div>
    </LightRays>
  );
}
