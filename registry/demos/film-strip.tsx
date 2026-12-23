import { FilmStrip } from "@/components/ui/film-strip";

// Stand-in artwork. Use your own photos.
const frames = [
  { src: "/art/dunes.webp", alt: "Sand dunes under a low sun" },
  { src: "/art/tide.webp", alt: "A full moon over dark water" },
  { src: "/art/orbs.webp", alt: "Red, yellow and blue spheres on a cream plinth" },
  { src: "/art/ring.webp", alt: "A chrome ring in orbit on a violet sky" },
  { src: "/art/peaks.webp", alt: "Misty blue mountain ridges" },
  { src: "/art/arches.webp", alt: "Pink arches and steps against a blue sky" },
  { src: "/art/lattice.webp", alt: "A white lattice sphere on red" },
  { src: "/art/blocks.webp", alt: "A landscape of green blocks" },
];

export default function FilmStripDemo() {
  return <FilmStrip label="Film stills" frames={frames} edgeText="SHIFU 400" className="h-[38rem]" />;
}
