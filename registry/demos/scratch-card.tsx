import { ScratchCard } from "@/components/ui/scratch-card";

export default function ScratchCardDemo() {
  return (
    <ScratchCard message="Scratch to win">
      <div className="flex h-56 flex-col items-center justify-center rounded-ui bg-accent p-6 text-center text-accent-foreground">
        <p className="text-sm font-medium">You won</p>
        <p className="display mt-2 text-6xl">20% off</p>
        <p className="mt-4 text-sm font-medium">Use code NIGHTSWIM by January 31</p>
      </div>
    </ScratchCard>
  );
}
