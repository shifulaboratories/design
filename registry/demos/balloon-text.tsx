"use client";

import * as React from "react";
import { BalloonText, type BalloonTextProps } from "@/components/ui/balloon-text";
import { SegmentedControl } from "@/components/ui/tabs";

export default function BalloonTextDemo() {
  const [foil, setFoil] = React.useState<NonNullable<BalloonTextProps["foil"]>>("accent");
  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-4">
      <BalloonText text="Hooray" foil={foil} />
      <SegmentedControl
        value={foil}
        onValueChange={setFoil}
        options={[
          { value: "accent", label: "Accent" },
          { value: "party", label: "Party" },
          { value: "silver", label: "Silver" },
        ]}
      />
    </div>
  );
}
