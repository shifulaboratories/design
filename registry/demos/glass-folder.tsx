import { GlassFolder } from "@/components/ui/glass-folder";

// Stand-in artwork. Use your own files.
const items = [
  { src: "/art/peaks-s.webp", alt: "Misty blue mountain ridges", title: "Ridge", href: "#ridge" },
  { src: "/art/lattice-s.webp", alt: "A white lattice sphere on red", title: "Lattice", href: "#lattice" },
  { src: "/art/tide-s.webp", alt: "A full moon over dark water", title: "Night Tide", href: "#night-tide" },
  { src: "/art/orbs-s.webp", alt: "Red, yellow and blue spheres on a cream plinth", title: "Plinth", href: "#plinth" },
  { src: "/art/blocks-s.webp", alt: "A landscape of green blocks", title: "Terrain", href: "#terrain" },
];

export default function GlassFolderDemo() {
  return <GlassFolder name="Launch renders" detail="5 images" items={items} defaultOpen className="h-[38rem]" />;
}
