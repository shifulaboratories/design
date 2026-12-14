import { Eyebrow } from "@/components/ui/eyebrow";

export default function EyebrowDemo() {
  return (
    <div className="flex flex-col gap-6">
      <Eyebrow>A studio of vertical properties</Eyebrow>
      <div className="flex flex-col gap-3">
        <Eyebrow index="01">The method</Eyebrow>
        <h2 className="display text-4xl">Three rungs. Every property climbs all three.</h2>
      </div>
    </div>
  );
}
