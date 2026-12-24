import { ContourMap } from "@/components/ui/contour-map";

export default function ContourMapDemo() {
  return (
    <ContourMap className="min-h-[34rem] place-items-end justify-items-start">
      <div className="flex max-w-md flex-col gap-3 p-2">
        <h3 className="display text-(length:--type-hero)">Know the terrain</h3>
        <p className="text-lg">Move to raise a hill. Click to send out a ridge.</p>
      </div>
    </ContourMap>
  );
}
