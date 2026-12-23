"use client";

import * as React from "react";
import { FurText, type FurTextProps } from "@/components/ui/fur-text";
import { SegmentedControl } from "@/components/ui/tabs";

export default function FurTextDemo() {
  const [coat, setCoat] = React.useState<NonNullable<FurTextProps["coat"]>>("accent");
  return (
    <div className="flex w-full max-w-4xl flex-col items-center gap-4">
      <FurText text="Pet me" coat={coat} />
      <SegmentedControl
        value={coat}
        onValueChange={setCoat}
        options={[
          { value: "accent", label: "Accent" },
          { value: "calico", label: "Calico" },
          { value: "foreground", label: "Plain" },
        ]}
      />
    </div>
  );
}
