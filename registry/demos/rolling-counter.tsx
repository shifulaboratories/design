"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { RollingCounter } from "@/components/ui/rolling-counter";

const sales = [1840, 12650, 960, 48200];

export default function RollingCounterDemo() {
  const [count, setCount] = React.useState(0);
  const total = 1284930 + Array.from({ length: count }, (_, i) => sales[i % sales.length]).reduce((a, b) => a + b, 0);
  return (
    <div className="@container flex w-full max-w-xl flex-col items-center gap-8 text-center">
      <div>
        <p className="text-sm text-muted">Revenue this year</p>
        <RollingCounter value={total} prefix="$" className="display mt-2 text-(length:--type-hero)" />
      </div>
      <dl className="flex flex-wrap justify-center gap-x-12 gap-y-4">
        <div className="flex flex-col-reverse">
          <dt className="text-sm text-muted">Deals closed</dt>
          <dd>
            <RollingCounter value={318 + count} className="display text-3xl" />
          </dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-sm text-muted">Renewal rate</dt>
          <dd>
            <RollingCounter value={96.4} suffix="%" format={{ minimumFractionDigits: 1 }} className="display text-3xl" />
          </dd>
        </div>
      </dl>
      <Button onClick={() => setCount((c) => c + 1)}>Close a deal</Button>
    </div>
  );
}
