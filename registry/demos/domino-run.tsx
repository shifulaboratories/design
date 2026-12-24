import { DominoRun } from "@/components/ui/domino-run";

export default function DominoRunDemo() {
  return (
    <div className="@container w-full max-w-4xl">
      <DominoRun label="How one customer becomes a market" steps={["One happy customer", "Two referrals", "A case study", "The whole market"]} />
    </div>
  );
}
