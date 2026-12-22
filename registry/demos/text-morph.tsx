"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { TextMorph } from "@/components/ui/text-morph";

export default function TextMorphDemo() {
  const [paused, setPaused] = React.useState(false);
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-8 text-center">
      <h3 className="display text-4xl sm:text-6xl">
        We automate
        <br />
        <TextMorph words={["invoices", "follow-ups", "reports", "onboarding"]} loop paused={paused} className="text-accent" />
      </h3>
      <Button variant="outline" className="motion-reduce:hidden" onClick={() => setPaused((p) => !p)}>
        {paused ? "Play" : "Pause"}
      </Button>
    </div>
  );
}
