import { InkBloom } from "@/components/ui/ink-bloom";

export default function InkBloomDemo() {
  return (
    <InkBloom
      className="max-w-2xl"
      interval={5}
      pictures={[
        { src: "/art/arches.webp", alt: "Pink arches and steps with a yellow ball", title: "Arches" },
        { src: "/art/peaks.webp", alt: "Layers of misty blue-green mountains", title: "Peaks" },
        { src: "/art/candy.webp", alt: "Coloured beads and blocks on yellow", title: "Candy" },
        { src: "/art/tide.webp", alt: "A pale moon over a dark sea", title: "Tide" },
      ]}
    />
  );
}
