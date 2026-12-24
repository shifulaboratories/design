import { MetalDial } from "@/components/ui/metal-dial";

export default function MetalDialDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col items-center rounded-ui border border-border bg-surface px-6 py-7 shadow-ui">
      <MetalDial label="Living room" min={16} max={28} step={0.5} defaultValue={22.5} unit="°C" />
      <p className="mt-1 text-sm text-muted">Turn it, flick it or use the arrow keys</p>
    </div>
  );
}
