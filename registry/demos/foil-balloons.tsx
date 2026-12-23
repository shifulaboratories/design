"use client";
import * as React from "react";
import { FoilBalloons } from "@/components/ui/foil-balloons";
import { SegmentedControl } from "@/components/ui/tabs";

export default function FoilBalloonsDemo() {
  const [foil, setFoil] = React.useState<"gold" | "silver" | "rose" | "accent">("gold");
  return (
    <div className="grid w-full max-w-3xl grid-cols-1 justify-items-center gap-4">
      <FoilBalloons text="100K" foil={foil} label="100K customers" />
      <p className="text-center text-foreground">One hundred thousand customers. Thank you.</p>
      <SegmentedControl
        value={foil}
        onValueChange={setFoil}
        options={[
          { value: "gold", label: "Gold" },
          { value: "silver", label: "Silver" },
          { value: "rose", label: "Rose" },
          { value: "accent", label: "Brand" },
        ]}
      />
    </div>
  );
}
