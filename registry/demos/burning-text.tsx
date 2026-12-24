import { BurningText } from "@/components/ui/burning-text";

export default function BurningTextDemo() {
  return (
    <div className="@container w-full max-w-4xl">
      <BurningText words={["Old habits", "New rules", "No limits"]} className="h-[clamp(20rem,45cqi,24rem)]" />
    </div>
  );
}
