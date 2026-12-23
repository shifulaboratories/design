import { FlipSequins } from "@/components/ui/flip-sequins";

export default function FlipSequinsDemo() {
  return (
    <div className="grid w-full max-w-2xl justify-items-center gap-3">
      <FlipSequins text="Hey" backs={{ src: "/art/orbs.webp" }} fronts={{ color: "#8f3df0" }} label="Purple sequins with a picture on their backs. The word Hey is flipped over." />
      <p className="text-center text-sm text-muted">Stroke down to flip the sequins, and up to smooth them.</p>
    </div>
  );
}
