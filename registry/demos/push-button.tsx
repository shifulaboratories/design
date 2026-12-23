"use client";

import * as React from "react";
import { Mic, MicOff, Rocket, Video, VideoOff } from "lucide-react";
import { PushButton } from "@/components/ui/push-button";

export default function PushButtonDemo() {
  const [muted, setMuted] = React.useState(true);
  const [hidden, setHidden] = React.useState(false);
  return (
    <div className="flex flex-col items-center gap-9 py-6">
      <PushButton tone="accent" size="lg">
        <Rocket className="size-5" /> Launch campaign
      </PushButton>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <PushButton>Next</PushButton>
        <PushButton tone="success">Approve</PushButton>
        <PushButton tone="danger">Reject</PushButton>
      </div>
      <div className="flex items-center gap-4">
        <PushButton tone="surface" pressed={muted} onClick={() => setMuted(!muted)}>
          {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />} Mute
        </PushButton>
        <PushButton tone="surface" pressed={hidden} onClick={() => setHidden(!hidden)}>
          {hidden ? <VideoOff className="size-4" /> : <Video className="size-4" />} Hide video
        </PushButton>
      </div>
    </div>
  );
}
