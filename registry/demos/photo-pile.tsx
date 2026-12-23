import { PhotoPile } from "@/components/ui/photo-pile";

// Stand-in artwork. Use your own photos.
const photos = [
  { src: "/art/peaks-s.webp", alt: "Misty blue mountain ridges", caption: "Above the clouds" },
  { src: "/art/candy-s.webp", alt: "Glossy sweets on yellow", caption: "Lunch, apparently", note: "Theo ate the blue ones. All of them." },
  { src: "/art/folds-s.webp", alt: "Folds of violet and orange light", caption: "Lens cap half on" },
  { src: "/art/ring-s.webp", alt: "A chrome ring in orbit on a violet sky", caption: "The prototype", note: "It worked on the first try. Nobody believed us." },
  { src: "/art/arches-s.webp", alt: "Pink arches and steps against a blue sky", caption: "Casa Rosa" },
  { src: "/art/tide-s.webp", alt: "A full moon over dark water", caption: "Night swim", note: "11 degrees. Never again. Same time next year?" },
  { src: "/art/dunes-s.webp", alt: "Sand dunes under a low sun", caption: "Day one", note: "Ana got us lost. Worth it." },
];

export default function PhotoPileDemo() {
  return <PhotoPile label="Offsite 2026" photos={photos} className="h-[40rem]" />;
}
