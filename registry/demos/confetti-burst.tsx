"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfettiBurst } from "@/components/ui/confetti-burst";

export default function ConfettiBurstDemo() {
  // Starts at 1 so the preview pops once by itself. In your app, start at 0.
  const [wins, setWins] = React.useState(1);
  return (
    <div className="flex w-full max-w-sm flex-col items-center pb-6 pt-44 text-center">
      <p className="text-sm text-muted">Invoice 1042</p>
      <p className="display mt-1 text-4xl">$12,400</p>
      <ConfettiBurst trigger={wins} className="mt-6">
        <Button size="lg" onClick={() => setWins(wins + 1)}>
          <Check className="size-4" /> Mark as paid
        </Button>
      </ConfettiBurst>
    </div>
  );
}
