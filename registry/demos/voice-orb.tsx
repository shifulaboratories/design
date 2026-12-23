"use client";
import * as React from "react";
import { Mic, MicOff } from "lucide-react";
import { VoiceOrb, useMicrophone, type VoiceState } from "@/components/ui/voice-orb";
import { Button } from "@/components/ui/button";

const states: VoiceState[] = ["idle", "listening", "thinking", "speaking"];

export default function VoiceOrbDemo() {
  const mic = useMicrophone();
  const [state, setState] = React.useState<VoiceState>("speaking");
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <VoiceOrb state={mic.stream ? "listening" : state} stream={mic.stream} caption={mic.stream ? "Say something" : undefined} />
      <div className="flex flex-wrap justify-center gap-2">
        {states.map((s) => (
          <Button key={s} size="sm" variant={!mic.stream && s === state ? "primary" : "outline"} aria-pressed={!mic.stream && s === state} onClick={() => { mic.stop(); setState(s); }}>
            {s[0].toUpperCase() + s.slice(1)}
          </Button>
        ))}
        <Button size="sm" variant="outline" onClick={mic.stream ? mic.stop : mic.start}>
          {mic.stream ? <MicOff aria-hidden className="size-4" /> : <Mic aria-hidden className="size-4" />}
          {mic.stream ? "Stop" : "Use my voice"}
        </Button>
      </div>
      {mic.error && <p role="alert" className="text-center text-sm text-danger">{mic.error}</p>}
    </div>
  );
}
