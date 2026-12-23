"use client";

import * as React from "react";
import { MarketMap } from "@/components/ui/market-map";

const SECTORS: [string, [string, number][]][] = [
  ["Software", [["Northwind", 940], ["Acme", 610], ["Lumen", 420], ["Quill", 260], ["Tally", 180], ["Orbit", 120]]],
  ["Finance", [["Harbor", 560], ["Ledgerly", 340], ["Kestrel", 210], ["Mint & Co", 130]]],
  ["Health", [["Vitalis", 480], ["Juniper", 300], ["Clearwell", 170], ["Pulse", 90]]],
  ["Retail", [["Marlow", 360], ["Basket", 240], ["Fable", 150], ["Loom", 80]]],
  ["Energy", [["Helio", 310], ["Tidal", 190], ["Emberline", 110]]],
];

/** Made-up market: each name wanders on its own waves. */
const price = (seed: number, t: number) => Math.sin(t * 0.11 + seed * 2.3) * 2.2 + Math.sin(t * 0.37 + seed * 5.1) * 1.1 + Math.sin(t * 0.9 + seed) * 0.4;

function market(now: number) {
  let seed = 0;
  return SECTORS.map(([name, items]) => ({
    name,
    items: items.map(([item, size]) => {
      const s = ++seed;
      // Only some names trade at any moment.
      const t = now - ((now + s * 3) % 4);
      const change = price(s, t);
      return { name: item, size: size * (1 + change * 0.09), change: Math.round(change * 10) / 10, trend: Array.from({ length: 24 }, (_, i) => price(s, t - 23 + i)) };
    }),
  }));
}

export default function MarketMapDemo() {
  const [now, setNow] = React.useState(30);

  // Swap this timer for your own feed.
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((n) => n + 1), 1100);
    return () => clearInterval(timer);
  }, []);
  const groups = React.useMemo(() => market(now), [now]);

  return <MarketMap title="Accounts by revenue" groups={groups} prefix="$" suffix="k" />;
}
