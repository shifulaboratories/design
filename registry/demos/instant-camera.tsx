import { InstantCamera } from "@/components/ui/instant-camera";

const photos = [
  { src: "/art/peaks.webp", caption: "First morning, 6 am" },
  { src: "/art/dunes.webp", caption: "The long way round" },
  { src: "/art/tide.webp", caption: "Last swim of the year" },
  { src: "/art/arches.webp", caption: "Studio visit" },
];

export default function InstantCameraDemo() {
  return <InstantCamera photos={photos} webcam sound />;
}
