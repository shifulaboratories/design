import { DrumMenu } from "@/components/ui/drum-menu";

const items = [
  { label: "Dunes", href: "#", image: "/art/dunes.webp", note: "Seven days on foot" },
  { label: "Peaks", href: "#", image: "/art/peaks.webp", note: "Huts and high passes" },
  { label: "Tides", href: "#", image: "/art/tide.webp", note: "Small boats, long evenings" },
  { label: "Cities", href: "#", image: "/art/arches.webp", note: "Four architects show you theirs" },
  { label: "Journal", href: "#", image: "/art/folds.webp", note: "Notes from the road" },
  { label: "Book", href: "#", image: "/art/orbs.webp", note: "Places from May" },
];

export default function DrumMenuDemo() {
  return (
    <div data-thumb-scroll="0">
      <DrumMenu items={items} contained defaultOpen className="h-[600px]">
        <div className="relative flex h-full flex-col justify-end p-[clamp(1.5rem,6%,4rem)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
          <img src="/art/dunes-w.webp" alt="" className="absolute inset-0 size-full object-cover" />
          <h3 className="relative w-fit rounded-ui bg-background px-6 py-5 text-2xl font-semibold shadow-ui">Walks worth the blisters.</h3>
        </div>
      </DrumMenu>
    </div>
  );
}
