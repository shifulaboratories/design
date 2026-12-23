import { CoverFlow } from "@/components/ui/cover-flow";

// Stand-in artwork. Use your own photos.
const records = [
  { src: "/art/peaks-s.webp", alt: "Misty blue mountain ridges", title: "High Country", caption: "North Of Here" },
  { src: "/art/candy-s.webp", alt: "Glossy sweets on yellow", title: "Sweet Shop", caption: "Penny Arcade" },
  { src: "/art/dunes-s.webp", alt: "Sand dunes under a low sun", title: "Long Light", caption: "The Hours" },
  { src: "/art/ring-s.webp", alt: "A chrome ring in orbit on a violet sky", title: "Orbit", caption: "Satellites" },
  { src: "/art/tide-s.webp", alt: "A full moon over dark water", title: "Night Tide", caption: "Harbour Lights" },
  { src: "/art/arches-s.webp", alt: "Pink arches and steps against a blue sky", title: "Casa Rosa", caption: "Marlow" },
  { src: "/art/folds-s.webp", alt: "Folds of violet and orange light", title: "Afterglow", caption: "Vera Lune" },
  { src: "/art/lattice-s.webp", alt: "A white lattice sphere on red", title: "Lattice", caption: "Red Room" },
  { src: "/art/orbs-s.webp", alt: "Red, yellow and blue spheres on a cream plinth", title: "Plinth", caption: "Still Life" },
];

export default function CoverFlowDemo() {
  return <CoverFlow label="Records" items={records} defaultIndex={4} />;
}
