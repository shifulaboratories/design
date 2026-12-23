"use client";

import { PullCord } from "@/components/ui/pull-cord";

export default function PullCordDemo() {
  return (
    <PullCord label="Open for new work" defaultChecked className="max-w-lg">
      {(on) => (
        <>
          <p className="display text-3xl">{on ? "We are open" : "Closed for now"}</p>
          <p className="mx-auto mt-2 max-w-xs text-sm text-white/80">{on ? "Two project spots left for January. Come and say hello." : "Pull the cord when you are ready for new clients."}</p>
        </>
      )}
    </PullCord>
  );
}
