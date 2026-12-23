"use client";

import * as React from "react";
import { StringSlider } from "@/components/ui/string-slider";
import { Switch } from "@/components/ui/switch";

export default function StringSliderDemo() {
  const [sound, setSound] = React.useState(false);
  return (
    <div className="w-full max-w-md rounded-ui border border-border bg-surface p-6 shadow-ui">
      <StringSlider label="Tempo" min={60} max={180} defaultValue={128} format={(v) => `${v} BPM`} sound={sound} />
      <StringSlider label="Reverb" defaultValue={35} format={(v) => `${v}%`} sound={sound} />
      <StringSlider label="Warmth" min={-10} max={10} defaultValue={4} format={(v) => (v > 0 ? `+${v}` : String(v))} sound={sound} />
      <div className="mt-1 flex items-center justify-between gap-4 border-t border-border pt-4">
        <p className="text-sm text-muted">Pull a bead down and let go</p>
        <Switch label="Sound" checked={sound} onCheckedChange={setSound} />
      </div>
    </div>
  );
}
