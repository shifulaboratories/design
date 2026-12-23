import { ShaderSlideshow } from "@/components/ui/shader-slideshow";

// Stand-in artwork. Use your own photos.
const slides = [
  { src: "/art/dunes-w.webp", alt: "Sand dunes under a low sun", title: "Long Light", caption: "Desert lodge, 2026" },
  { src: "/art/tide-w.webp", alt: "A full moon over dark water", title: "Night Tide", caption: "Ferry company, 2026" },
  { src: "/art/arches-w.webp", alt: "Pink arches and steps against a blue sky", title: "Casa Rosa", caption: "Hotel, 2025" },
  { src: "/art/peaks-w.webp", alt: "Misty blue mountain ridges", title: "High Country", caption: "Outdoor brand, 2025" },
];

export default function ShaderSlideshowDemo() {
  return <ShaderSlideshow label="Selected work" effect="melt" slides={slides} className="h-[36rem] rounded-none" />;
}
