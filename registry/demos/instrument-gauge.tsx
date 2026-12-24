"use client";

import * as React from "react";
import { InstrumentGauge } from "@/components/ui/instrument-gauge";

export default function InstrumentGaugeDemo() {
  const [now, setNow] = React.useState(3);

  // Swap this timer for your own feed.
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setNow((n) => n + 1), 1300);
    return () => clearInterval(timer);
  }, []);
  const wave = (a: number, b: number) => Math.sin(now * a) * 0.6 + Math.sin(now * b) * 0.4;

  return (
    <div className="@container w-full max-w-3xl">
      <div className="grid grid-cols-2 items-end gap-x-6 gap-y-10 @2xl:grid-cols-[1fr_1.7fr_1fr]">
        <InstrumentGauge className="col-span-2 mx-auto @2xl:order-2 @2xl:col-span-1" label="Requests" value={Math.round(7600 + wave(0.9, 2.1) * 3100)} max={12000} unit="per second" defaultLimit={9500} />
        <InstrumentGauge className="@2xl:order-1" label="Memory" value={Math.round(58 + wave(0.5, 1.3) * 14)} unit="%" defaultLimit={85} />
        <InstrumentGauge className="@2xl:order-3" label="Response" value={Math.round(210 + wave(0.7, 1.7) * 120)} max={500} unit="ms" defaultLimit={400} />
      </div>
    </div>
  );
}
