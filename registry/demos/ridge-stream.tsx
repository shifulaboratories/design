"use client";

import * as React from "react";
import { RidgeStream } from "@/components/ui/ridge-stream";

const COLUMNS = Array.from({ length: 56 }, (_, i) => {
  const ms = 10 * 200 ** (i / 55);
  return ms < 1000 ? `${ms < 100 ? Math.round(ms) : Math.round(ms / 10) * 10} ms` : `${(ms / 1000).toFixed(1)} s`;
});
const hump = (x: number, middle: number, spread: number) => Math.exp(-(((x - middle) / spread) ** 2));

/** Made-up response times: a fast cache peak, a slower database peak, and a slow spell that comes and goes. */
const moment = (t: number) =>
  COLUMNS.map((_, i) => {
    const x = i / 55;
    const slow = Math.max(0, Math.sin(t * 0.16)) ** 3;
    return (
      900 * hump(x, 0.22 + Math.sin(t * 0.13) * 0.03, 0.06 + Math.sin(t * 0.3) * 0.01) +
      (520 + Math.sin(t * 0.45) * 130) * hump(x, 0.5 + Math.sin(t * 0.09) * 0.05, 0.085) +
      760 * slow * hump(x, 0.8, 0.05) +
      45 * (1 + Math.sin(i * 1.7 + t * 0.9)) * hump(x, 0.5, 0.42)
    );
  });

export default function RidgeStreamDemo() {
  const [now, setNow] = React.useState(52);

  // Swap this timer for your own feed.
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((n) => n + 1), 700);
    return () => clearInterval(timer);
  }, []);
  const rows = React.useMemo(() => Array.from({ length: 36 }, (_, i) => moment(now - i)), [now]);

  return <RidgeStream title="Response times" columns={COLUMNS} rows={rows} every={0.7} unit="requests" />;
}
