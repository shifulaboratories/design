import { LenticularText } from "@/components/ui/lenticular-text";

export default function LenticularTextDemo() {
  return (
    <div className="w-full max-w-3xl">
      <LenticularText words={["Now you see it", "Now you don't", "Look again"]} />
    </div>
  );
}
