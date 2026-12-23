import { FutureFan } from "@/components/ui/future-fan";

export default function FutureFanDemo() {
  return (
    <FutureFan
      title="Monthly revenue"
      history={[38, 41, 40, 44, 47, 46, 51, 55, 58, 57, 62, 66]}
      steps={12}
      goal={110}
      defaultGrowth={4.2}
      defaultRisk={6}
      prefix="$"
      suffix="k"
    />
  );
}
