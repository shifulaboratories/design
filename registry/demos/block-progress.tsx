"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { BlockProgress } from "@/components/ui/block-progress";

export default function BlockProgressDemo() {
  const [value, setValue] = React.useState(38);
  const [run, setRun] = React.useState({ from: 38 });
  React.useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => {
      const steps = Math.floor((Date.now() - started) / 160);
      // Real work comes in uneven steps.
      const next = Math.min(100, Math.round(run.from + steps * 2.5 + Math.sin(steps * 2)));
      setValue(Math.max(run.from, next));
      if (next === 100) clearInterval(timer);
    }, 160);
    return () => clearInterval(timer);
  }, [run]);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <BlockProgress value={value} label="Importing 4,200 contacts" doneLabel="All contacts imported" />
      <Button variant="outline" size="sm" disabled={value < 100} onClick={() => { setValue(0); setRun({ from: 0 }); }}>
        Import again
      </Button>
    </div>
  );
}
