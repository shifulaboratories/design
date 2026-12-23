import { PullCordMenu } from "@/components/ui/pull-cord-menu";

const items = [
  { label: "Projects", href: "#", image: "/art/arches.webp", current: true },
  { label: "Studio", href: "#", image: "/art/folds.webp" },
  { label: "Materials", href: "#", image: "/art/blocks.webp" },
  { label: "Journal", href: "#", image: "/art/dunes.webp" },
  { label: "Visit", href: "#", image: "/art/tide.webp" },
];

export default function PullCordMenuDemo() {
  return (
    <div data-thumb-scroll="0">
      <PullCordMenu items={items} contained defaultOpen className="h-[600px]" footer="14 Harbour Lane, open Tuesday to Saturday">
        <div className="relative flex h-full flex-col justify-end bg-surface p-[clamp(1.5rem,6%,4rem)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a plain image keeps the demo easy to copy */}
          <img src="/art/arches-w.webp" alt="" className="absolute inset-0 size-full object-cover" />
          <div className="relative max-w-md rounded-ui bg-background p-6 shadow-ui">
            <h3 className="display text-3xl">Rooms that hold the light.</h3>
            <p className="mt-3 text-muted">Pull the cord to look around the studio.</p>
          </div>
        </div>
      </PullCordMenu>
    </div>
  );
}
