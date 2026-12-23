import { WaveText } from "@/components/ui/wave-text";

export default function WaveTextDemo() {
  return (
    <div className="@container flex w-full max-w-3xl flex-col items-center gap-5 py-6 text-center">
      <h3 className="display text-(length:--type-hero)">
        <WaveText text="Make some waves" />
      </h3>
      <p className="text-muted">Move your pointer across the letters.</p>
    </div>
  );
}
