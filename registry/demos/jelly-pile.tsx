import { JellyPile } from "@/components/ui/jelly-pile";

export default function JellyPileDemo() {
  return (
    <div className="@container w-full max-w-3xl">
      <JellyPile label="What the studio does" items={["Branding", "Websites", "Motion", "3D", "Packaging", "Strategy", "Copy", "Launches", "Play"]} />
    </div>
  );
}
