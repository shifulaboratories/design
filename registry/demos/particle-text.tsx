"use client";

import * as React from "react";
import { ParticleText } from "@/components/ui/particle-text";
import { SegmentedControl } from "@/components/ui/tabs";

const words = ["Build", "Launch", "Grow"];

export default function ParticleTextDemo() {
  const [word, setWord] = React.useState(words[0]);
  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-4">
      <ParticleText text={word} height={260} />
      <SegmentedControl options={words.map((w) => ({ value: w, label: w }))} value={word} onValueChange={setWord} />
    </div>
  );
}
