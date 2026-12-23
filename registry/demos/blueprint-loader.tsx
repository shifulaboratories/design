"use client";

import * as React from "react";
import { ArrowUpRight, Users, Wallet } from "lucide-react";
import { BlueprintLoader } from "@/components/ui/blueprint-loader";
import { Button } from "@/components/ui/button";

export default function BlueprintLoaderDemo() {
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 5200);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-5">
      <BlueprintLoader loading={loading} label="Loading your report">
        <div className="rounded-ui border border-border bg-surface p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold tracking-tight">November report</h3>
              <p className="mt-1 text-sm text-muted">Northwind Studio, all projects</p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-pill bg-primary text-sm font-medium text-primary-foreground">NS</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[{ icon: Wallet, label: "Revenue", value: "$48,200" }, { icon: Users, label: "New clients", value: "17" }].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-[min(var(--radius),0.75rem)] border border-border bg-background p-4 pb-6">
                <Icon aria-hidden className="size-5 text-accent" />
                <p className="mt-3 text-sm text-muted">{label}</p>
                <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <div aria-hidden className="mt-4 flex h-28 items-end gap-2">
            {[38, 52, 44, 61, 58, 72, 66, 84, 79, 96].map((height, i) => (
              <span key={i} className="flex-1 rounded-t-[3px] bg-accent" style={{ height: `${height}%` }} />
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-sm">
            <ArrowUpRight aria-hidden className="size-4 text-success" /> Up 22% on October, the best month so far.
          </p>
        </div>
      </BlueprintLoader>
      <Button size="sm" variant="outline" disabled={loading} onClick={() => setLoading(true)}>Load it again</Button>
    </div>
  );
}
