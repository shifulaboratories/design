import { TwoWayText } from "@/components/ui/two-way-text";

export default function TwoWayTextDemo() {
  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-2 text-center">
      <TwoWayText front="THINK" side="BUILD" />
      <p className="text-sm text-muted">One sculpture, two words. Drag it or press it to turn it.</p>
    </div>
  );
}
