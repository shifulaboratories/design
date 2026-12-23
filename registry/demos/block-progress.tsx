"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { BlockProgress } from "@/components/ui/block-progress";

export default function BlockProgressDemo() {
  const [value, setValue] = React.useState(38);
  React.useEffect(() => {
    if (value >= 100) return;
    // Real work comes in uneven steps.
    const timer = setTimeout(() => setValue(Math.min(100, value + 1 + ((value * 7) % 4))), 160);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <BlockProgress value={value} label="Importing 4,200 contacts" doneLabel="All contacts imported" />
      <Button variant="outline" size="sm" disabled={value < 100} onClick={() => setValue(0)}>
        Import again
      </Button>
    </div>
  );
}
