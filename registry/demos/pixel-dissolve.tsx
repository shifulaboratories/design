import { PixelDissolve } from "@/components/ui/pixel-dissolve";

// Stand-in artwork. Use your own photos.
const images = [
  { src: "/art/orbs.webp", alt: "Red, yellow and blue spheres on a cream plinth", title: "Plinth" },
  { src: "/art/ring.webp", alt: "A chrome ring in orbit on a violet sky", title: "Orbit" },
  { src: "/art/blocks.webp", alt: "A landscape of green blocks", title: "Terrain" },
  { src: "/art/lattice.webp", alt: "A white lattice sphere on red", title: "Lattice" },
];

export default function PixelDissolveDemo() {
  return <PixelDissolve label="Studio renders" images={images} className="max-w-2xl" />;
}
