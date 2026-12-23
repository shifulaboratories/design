import { RetroTv } from "@/components/ui/retro-tv";

const channels = [
  { title: "Dune Hotel", description: "Brand, site and booking flow", image: "/art/dunes-w.webp", href: "#dune-hotel" },
  { title: "High Country", description: "A film series for a trail map app", image: "/art/peaks-w.webp", href: "#high-country" },
  { title: "Tideline", description: "Packaging and shop for a swimwear label", image: "/art/tide-w.webp", href: "#tideline" },
  { title: "Archway", description: "Launch campaign for a property fund", image: "/art/arches-w.webp", href: "#archway" },
];

export default function RetroTvDemo() {
  return <RetroTv channels={channels} linkLabel="See the project" />;
}
