import { HelixGallery } from "@/components/ui/helix-gallery";

// Stand-in artwork. Use your own photos.
const items = [
  { src: "/art/tide.webp", alt: "A full moon over dark water" },
  { src: "/art/orbs.webp", alt: "Red, yellow and blue spheres on a cream plinth" },
  { src: "/art/blocks.webp", alt: "A landscape of green blocks" },
  { src: "/art/dunes.webp", alt: "Sand dunes under a low sun" },
  { src: "/art/ring.webp", alt: "A chrome ring in orbit on a violet sky" },
  { src: "/art/arches.webp", alt: "Pink arches and steps against a blue sky" },
  { src: "/art/lattice.webp", alt: "A white lattice sphere on red" },
  { src: "/art/peaks.webp", alt: "Misty blue mountain ridges" },
  { src: "/art/candy.webp", alt: "Glossy sweets on yellow" },
  { src: "/art/folds.webp", alt: "Folds of violet and orange light" },
];

export default function HelixGalleryDemo() {
  return <HelixGallery label="Studio work" items={items} className="h-[44rem]" />;
}
