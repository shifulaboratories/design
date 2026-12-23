import { BurningText } from "@/components/ui/burning-text";

export default function BurningTextDemo() {
  return (
    <div className="w-full max-w-4xl">
      <BurningText words={["Old habits", "New rules", "No limits"]} className="h-80 sm:h-96" />
    </div>
  );
}
