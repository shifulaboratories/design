import { FlipWallMenu } from "@/components/ui/flip-wall-menu";

const items = [
  { label: "Collection", href: "#", image: "/art/peaks-w.webp" },
  { label: "Workshop", href: "#", image: "/art/candy.webp" },
  { label: "Stores", href: "#", image: "/art/tide-w.webp" },
  { label: "Stories", href: "#", image: "/art/dunes-w.webp" },
  { label: "Contact", href: "#", image: "/art/lattice.webp" },
];

export default function FlipWallMenuDemo() {
  return (
    <div data-thumb-scroll="0" className="@container">
      <FlipWallMenu items={items} contained defaultOpen className="h-[600px]">
        <div className="flex h-full flex-col justify-between bg-surface p-[clamp(1.5rem,6%,4rem)]">
          <p className="text-lg font-semibold">Halden</p>
          <div>
            <h3 className="display max-w-2xl text-[clamp(2.25rem,7cqi,5rem)]">Outerwear for bad weather and good company.</h3>
            <p className="mt-5 max-w-md text-muted">Cut in Bergen since 1987. Repaired for free, for as long as you own it.</p>
          </div>
        </div>
      </FlipWallMenu>
    </div>
  );
}
