"use client";
import * as React from "react";
import { BurnAway } from "@/components/ui/burn-away";
import { Button } from "@/components/ui/button";

export default function BurnAwayDemo() {
  const [sheet, setSheet] = React.useState(0);
  const [burned, setBurned] = React.useState(false);
  return (
    <div className="grid w-full max-w-lg justify-items-center gap-5 pt-20">
      <BurnAway key={sheet} heading="Read once, then burn" text="Touch the paper anywhere to set it alight." onBurned={() => setBurned(true)}>
        <div className="flex min-h-72 flex-col items-center justify-center rounded-ui border border-border bg-surface p-6 text-center text-foreground">
          <p className="text-sm font-medium">Tonight&rsquo;s door code</p>
          <p className="display mt-2 text-7xl tabular-nums">4417</p>
          <p className="mt-4 text-sm text-muted">Works from nine until midnight.</p>
        </div>
      </BurnAway>
      <Button
        disabled={!burned}
        onClick={() => {
          setBurned(false);
          setSheet(sheet + 1);
        }}
      >
        New sheet
      </Button>
    </div>
  );
}
