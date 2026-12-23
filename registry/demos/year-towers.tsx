import { YearTowers } from "@/components/ui/year-towers";

/** Made-up orders: quiet weekends, a summer lull and a rush before the holidays. */
const orders = Array.from({ length: 365 }, (_, i) => {
  const weekday = (i + 4) % 7;
  const weekend = weekday === 0 || weekday === 6 ? 0.35 : 1;
  const season = 0.55 + 0.25 * Math.sin(i / 38 + 1) + 0.9 * Math.exp(-(((i - 332) / 16) ** 2)) + 0.5 * Math.exp(-(((i - 128) / 9) ** 2));
  const luck = 0.7 + 0.6 * ((i * 0.61803) % 1);
  return Math.round(64 * weekend * season * luck);
});

export default function YearTowersDemo() {
  return <YearTowers title="A year of orders" start="2026-01-01" days={orders} noun="orders" />;
}
