import { ImageDreamer } from "@/components/ui/image-dreamer";

export default function ImageDreamerDemo() {
  return (
    <ImageDreamer
      alt="A cabin by a mountain lake"
      pictures={[
        { src: "/art/lake-summer.webp", name: "Summer" },
        { src: "/art/lake-winter.webp", name: "Snow" },
        { src: "/art/lake-autumn.webp", name: "Autumn" },
        { src: "/art/lake-night.webp", name: "Night" },
      ]}
    />
  );
}
