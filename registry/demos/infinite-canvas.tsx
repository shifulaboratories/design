import { InfiniteCanvas } from "@/components/ui/infinite-canvas";

// Stand-in artwork. Use your own photos.
const items = [
  { src: "/art/dunes-s.webp", alt: "Sand dunes under a low sun", title: "Long Light", href: "#long-light" },
  { src: "/art/orbs-s.webp", alt: "Red, yellow and blue spheres on a cream plinth", title: "Plinth", href: "#plinth" },
  { src: "/art/arches-s.webp", alt: "Pink arches and steps against a blue sky", title: "Casa Rosa", href: "#casa-rosa" },
  { src: "/art/ring-s.webp", alt: "A chrome ring in orbit on a violet sky", title: "Orbit", href: "#orbit" },
  { src: "/art/blocks-s.webp", alt: "A landscape of green blocks", title: "Terrain", href: "#terrain" },
  { src: "/art/folds-s.webp", alt: "Folds of violet and orange light", title: "Afterglow", href: "#afterglow" },
  { src: "/art/tide-s.webp", alt: "A full moon over dark water", title: "Night Tide", href: "#night-tide" },
  { src: "/art/candy-s.webp", alt: "Glossy sweets on yellow", title: "Sweet Shop", href: "#sweet-shop" },
  { src: "/art/peaks-s.webp", alt: "Misty blue mountain ridges", title: "High Country", href: "#high-country" },
  { src: "/art/lattice-s.webp", alt: "A white lattice sphere on red", title: "Lattice", href: "#lattice" },
];

export default function InfiniteCanvasDemo() {
  return <InfiniteCanvas label="Archive" items={items} className="h-[42rem]" />;
}
