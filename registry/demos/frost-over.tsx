"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { FrostOver } from "@/components/ui/frost-over";

export default function FrostOverDemo() {
  const [paused, setPaused] = React.useState(true);
  return (
    <div className="grid w-full max-w-md gap-4">
      <FrostOver frozen={paused} coverage={0.62}>
        <section className="flex min-h-80 flex-col justify-between rounded-ui border border-border bg-surface p-7 text-foreground">
          <div className="flex items-center justify-between text-sm font-medium">
            <span>Studio plan</span>
            <span className="text-muted">Renews monthly</span>
          </div>
          <div className="text-center">
            <p className="display text-6xl">$48</p>
            <p aria-live="polite" className="mt-3 font-medium">
              {paused ? "Frozen until February 1" : "Active again"}
            </p>
          </div>
          <div className="flex justify-between text-sm text-muted">
            <span>12 projects kept safe</span>
            <span>3 seats</span>
          </div>
        </section>
      </FrostOver>
      <Button className="justify-self-center" onClick={() => setPaused(!paused)}>
        {paused ? "Thaw my plan" : "Freeze my plan"}
      </Button>
    </div>
  );
}
