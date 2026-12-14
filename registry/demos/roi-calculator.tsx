import { RoiCalculator } from "@/components/ui/roi-calculator";

export default function RoiCalculatorDemo() {
  return (
    <RoiCalculator
      title="What is manual work costing you?"
      description="Think of one repetitive job: data entry, chasing invoices, copying leads between tools. Move the sliders."
      projectCost={6000}
      cta={{ label: "Book a call about it", href: "#" }}
    />
  );
}
