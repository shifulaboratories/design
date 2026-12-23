import { ContextTank } from "@/components/ui/context-tank";

export default function ContextTankDemo() {
  return (
    <ContextTank
      limit={200_000}
      items={[
        { id: "rules", name: "Instructions", tokens: 14_000, locked: true },
        { id: "tools", name: "Tools", tokens: 18_000, locked: true },
        { id: "handbook", name: "Handbook.pdf", tokens: 42_000, squashed: 12_000 },
        { id: "sales", name: "Sales 2025.csv", tokens: 26_000 },
        { id: "chat", name: "This chat", tokens: 58_000, squashed: 13_000 },
      ]}
      shelf={[
        { id: "contract", name: "Contract.pdf", tokens: 31_000, squashed: 9_000 },
        { id: "calls", name: "Call notes", tokens: 19_000 },
      ]}
    />
  );
}
