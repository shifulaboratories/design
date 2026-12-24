import { MoneyFlow } from "@/components/ui/money-flow";

export default function MoneyFlowDemo() {
  return (
    <MoneyFlow
      title="Where the money goes"
      highlight="Profit"
      prefix="$"
      suffix="k"
      flows={[
        { from: "Subscriptions", to: "Revenue", value: 640 },
        { from: "Services", to: "Revenue", value: 230 },
        { from: "Marketplace", to: "Revenue", value: 130 },
        { from: "Revenue", to: "Gross profit", value: 760 },
        { from: "Revenue", to: "Hosting", value: 150 },
        { from: "Revenue", to: "Support", value: 90 },
        { from: "Gross profit", to: "Product", value: 250 },
        { from: "Gross profit", to: "Sales", value: 170 },
        { from: "Gross profit", to: "Office", value: 70 },
        { from: "Gross profit", to: "Profit", value: 270 },
      ]}
    />
  );
}
