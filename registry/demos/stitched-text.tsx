import { StitchedText } from "@/components/ui/stitched-text";

export default function StitchedTextDemo() {
  return (
    <div className="@container w-full max-w-4xl">
      <StitchedText text="Made by hand" className="h-[clamp(20rem,45cqi,24rem)]" />
    </div>
  );
}
