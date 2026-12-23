import { GravitySheet } from "@/components/ui/gravity-sheet";

export default function GravitySheetDemo() {
  return (
    <div className="@container w-full max-w-3xl">
      <GravitySheet
        label="Share of the year's budget"
        suffix="%"
        items={[
          { label: "Product", weight: 52 },
          { label: "Sales", weight: 24 },
          { label: "Brand", weight: 14 },
          { label: "Events", weight: 6 },
          { label: "Snacks", weight: 4 },
        ]}
      />
      <p className="mt-3 text-center text-sm text-muted">Pick up a ball and drop it somewhere else.</p>
    </div>
  );
}
