"use client";

import * as React from "react";
import { LiveLine } from "@/components/ui/live-line";

/** Made-up orders per minute: a slow climb with busy spells. */
const orders = (minute: number) =>
  Math.round(420 + minute * 0.9 + Math.sin(minute * 0.21) * 34 + Math.sin(minute * 0.67) * 15 + Math.sin(minute * 1.9) * 7);

export default function LiveLineDemo() {
  const [now, setNow] = React.useState(68);

  // Swap this timer for your own feed.
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const data = React.useMemo(() => Array.from({ length: 60 }, (_, i) => orders(now - 59 + i)), [now]);

  return <LiveLine title="Orders per minute" data={data} every={1} />;
}
