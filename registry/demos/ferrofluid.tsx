"use client";
import * as React from "react";
import { Ferrofluid } from "@/components/ui/ferrofluid";

export default function FerrofluidDemo() {
  const [strength, setStrength] = React.useState(85);
  return (
    <Ferrofluid strength={strength / 100} className="min-h-[36rem] justify-between rounded-none!">
      <h2 className="display text-center text-(length:--type-hero)">Feel the field</h2>
      <label className="flex items-center gap-3 rounded-pill bg-surface px-4 py-2 text-sm">
        Magnet
        <input type="range" min={0} max={110} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="w-36 accent-accent" />
      </label>
    </Ferrofluid>
  );
}
