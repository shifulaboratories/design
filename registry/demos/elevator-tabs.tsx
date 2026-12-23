import { ElevatorTabs } from "@/components/ui/elevator-tabs";

const floors = [
  { label: "Lobby", title: "Coffee, and someone who knows your name", image: "/art/arches-w.webp" },
  { label: "Workshops", title: "Wood, metal and a very loud laser cutter", image: "/art/blocks.webp" },
  { label: "Studios", title: "Forty desks with north light", image: "/art/folds.webp" },
  { label: "Library", title: "Two thousand books and no phones", image: "/art/lattice.webp" },
  { label: "Roof", title: "Open until the sun is properly down", image: "/art/dunes-w.webp" },
];

export default function ElevatorTabsDemo() {
  return (
    <ElevatorTabs
      label="Floors"
      defaultIndex={2}
      floors={floors.map((floor) => ({
        label: floor.label,
        content: (
          <div className="flex h-full flex-col">
            {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
            <img src={floor.image} alt="" className="min-h-0 w-full flex-1 object-cover" />
            <div className="p-5">
              <h3 className="text-xl font-semibold">{floor.label}</h3>
              <p className="mt-1 text-sm text-muted">{floor.title}</p>
            </div>
          </div>
        ),
      }))}
    />
  );
}
