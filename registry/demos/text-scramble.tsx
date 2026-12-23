"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { TextScramble } from "@/components/ui/text-scramble";

const headlines = ["Know the trade.", "Pick the tools.", "Do the work."];

export default function TextScrambleDemo() {
  const [index, setIndex] = React.useState(0);
  return (
    <div className="@container flex w-full max-w-xl flex-col items-center gap-8 text-center">
      <h3 className="display text-(length:--type-hero)">
        <TextScramble text={headlines[index]} />
      </h3>
      <Button onClick={() => setIndex((i) => (i + 1) % headlines.length)}>
        <TextScramble text="Decode the next line" trigger="hover" />
      </Button>
    </div>
  );
}
