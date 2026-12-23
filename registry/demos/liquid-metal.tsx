"use client";
import * as React from "react";
import { LiquidMetal } from "@/components/ui/liquid-metal";
import { SegmentedControl } from "@/components/ui/tabs";

const mark = "M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z";

export default function LiquidMetalDemo() {
  const [finish, setFinish] = React.useState<"chrome" | "tinted">("chrome");
  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-2">
      <LiquidMetal path={mark} viewBox="0 0 100 100" finish={finish} label="Shifu logo in liquid metal" />
      <SegmentedControl
        value={finish}
        onValueChange={setFinish}
        options={[
          { value: "chrome", label: "Chrome" },
          { value: "tinted", label: "Tinted" },
        ]}
      />
    </div>
  );
}
