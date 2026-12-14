import { BalanceCard } from "@/components/ui/balance-card";

export default function BalanceCardDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-4 md:grid-cols-2">
      <BalanceCard
        label="Operating account"
        amount={248310.42}
        change={12904.1}
        period="vs last 30 days"
        points={[212, 218, 209, 224, 231, 226, 233, 229, 240, 238, 248]}
        moneyIn={96420}
        moneyOut={83515.9}
        asOf="Updated 9:41 AM"
      />
      <BalanceCard
        label="Payroll reserve"
        amount={61844.07}
        change={-18240.55}
        period="since Dec 1"
        points={[80, 80, 79, 79, 62, 62, 61.8]}
        moneyIn={0}
        moneyOut={18240.55}
      />
    </div>
  );
}
