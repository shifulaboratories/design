"use client";

import * as React from "react";
import { Droplets } from "lucide-react";
import { LiquidButton } from "@/components/ui/liquid-button";

export default function LiquidButtonDemo() {
  const [progress, setProgress] = React.useState(0.3);
  const full = progress >= 1;
  return (
    <div className="flex flex-col items-center gap-8 py-6">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <LiquidButton size="lg">
          <Droplets className="size-5" /> Dive in
        </LiquidButton>
        <LiquidButton size="lg" tone="accent">
          Get a quote
        </LiquidButton>
      </div>
      <div className="flex flex-col items-center gap-3">
        <LiquidButton
          tone="accent"
          className="w-56"
          progress={progress}
          onClick={() => setProgress(full ? 0 : Math.min(1, progress + 0.15))}
        >
          {full ? "Goal reached" : `${Math.round(progress * 100)}% funded`}
        </LiquidButton>
        <p className="text-sm text-muted">Click to top it up.</p>
      </div>
    </div>
  );
}
