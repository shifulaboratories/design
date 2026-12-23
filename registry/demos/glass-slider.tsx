"use client";

import { Sun, SunDim, Volume1, Volume2 } from "lucide-react";
import { GlassSlider } from "@/components/ui/glass-slider";

export default function GlassSliderDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-7 rounded-ui border border-border bg-surface p-7 shadow-ui">
      <GlassSlider label="Volume" defaultValue={64} format={(v) => `${v}%`} start={<Volume1 />} end={<Volume2 />} />
      <GlassSlider label="Brightness" defaultValue={38} format={(v) => `${v}%`} start={<SunDim />} end={<Sun />} />
      <GlassSlider label="Monthly budget" min={0} max={5000} step={500} ticks={11} defaultValue={3500} format={(v) => `$${v.toLocaleString("en-US")}`} />
    </div>
  );
}
