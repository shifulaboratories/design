import { SquishButton } from "@/components/ui/squish-button";

export default function SquishButtonDemo() {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-7 py-6 text-center">
      <SquishButton size="lg">Press me softly</SquishButton>
      <div className="flex flex-wrap items-center justify-center gap-5">
        <SquishButton tone="primary">Add to bag</SquishButton>
        <SquishButton tone="surface">Maybe later</SquishButton>
      </div>
    </div>
  );
}
