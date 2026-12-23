import { DotCrowd } from "@/components/ui/dot-crowd";

/** 1,200 made-up customers. Smaller teams, cheaper plans and shorter stays cancel more. */
const PLANS = ["Starter", "Team", "Business", "Enterprise"];
const SIZES = ["1 to 5", "6 to 20", "21 to 50", "51 to 200", "Over 200"];
const PLACES = ["Americas", "Europe", "Asia Pacific"];
const customers = Array.from({ length: 1200 }, (_, i) => {
  const a = (i * 0.61803) % 1, b = (i * 0.7549) % 1, c = (i * 0.5698) % 1, d = (i * 0.3247 + 0.13) % 1;
  const plan = a < 0.44 ? 0 : a < 0.76 ? 1 : a < 0.94 ? 2 : 3;
  const size = Math.max(0, Math.min(4, plan + (b < 0.35 ? -1 : b < 0.7 ? 0 : 1)));
  return {
    plan: PLANS[plan],
    size: SIZES[size],
    place: PLACES[c < 0.46 ? 0 : c < 0.8 ? 1 : 2],
    left: d < [0.19, 0.09, 0.045, 0.02][plan] + (size === 0 ? 0.08 : 0),
  };
});

export default function DotCrowdDemo() {
  return (
    <DotCrowd
      title="Who cancels, and why?"
      items={customers}
      noun="customers"
      highlight={{ by: "left", label: "cancelled" }}
      views={[
        { label: "By plan", by: "plan", order: PLANS },
        { label: "By team size", by: "size", as: "columns", order: SIZES },
        { label: "By region", by: "place" },
        { label: "Everyone" },
      ]}
    />
  );
}
