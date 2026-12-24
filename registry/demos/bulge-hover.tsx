import { BulgeHover } from "@/components/ui/bulge-hover";

export default function BulgeHoverDemo() {
  return (
    <div className="@container w-full max-w-4xl">
      <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4 @lg:gap-4">
      <BulgeHover
        src="/art/arches.webp"
        alt="Pink arches and steps against a blue sky"
        rest={{ x: 0.46, y: 0.52 }}
        strength={1}
        className="col-span-2 row-span-2 aspect-square"
      />
      <BulgeHover src="/art/ring.webp" alt="A chrome ring in orbit on a violet sky" radius={0.6} />
      <BulgeHover src="/art/lattice.webp" alt="A white lattice sphere on red" radius={0.6} />
      <BulgeHover src="/art/candy.webp" alt="Glossy sweets on yellow" radius={0.6} className="col-span-2 aspect-auto min-h-40" />
      </div>
    </div>
  );
}
