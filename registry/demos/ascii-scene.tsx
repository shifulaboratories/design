"use client";
import * as React from "react";
import { AsciiScene } from "@/components/ui/ascii-scene";
import { SegmentedControl } from "@/components/ui/tabs";

export default function AsciiSceneDemo() {
  const [shape, setShape] = React.useState<"knot" | "rings" | "cube">("knot");
  return (
    <div className="relative">
      <AsciiScene shape={shape} className="min-h-[36rem]" />
      <SegmentedControl
        className="absolute bottom-3 left-3"
        value={shape}
        onValueChange={setShape}
        options={[
          { value: "knot", label: "Knot" },
          { value: "rings", label: "Rings" },
          { value: "cube", label: "Cube" },
        ]}
      />
    </div>
  );
}
