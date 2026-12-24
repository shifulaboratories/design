import { TwistText } from "@/components/ui/twist-text";

export default function TwistTextDemo() {
  return (
    <div className="w-full max-w-4xl">
      <TwistText words={["Design", "Build", "Launch", "Repeat"]} />
    </div>
  );
}
