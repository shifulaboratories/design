import { DitherWave } from "@/components/ui/dither-wave";

export default function DitherWaveDemo() {
  return (
    <DitherWave className="min-h-[36rem] place-items-start">
      <div className="flex max-w-md flex-col gap-3 p-2">
        <h3 className="display text-(length:--type-hero)">Eight bits of summer</h3>
        <p className="text-lg">A whole ocean in four colours.</p>
      </div>
    </DitherWave>
  );
}
