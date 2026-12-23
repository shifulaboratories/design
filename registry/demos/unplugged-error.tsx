"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { UnpluggedError } from "@/components/ui/unplugged-error";

export default function UnpluggedErrorDemo() {
  const [round, setRound] = React.useState(0);
  return (
    <UnpluggedError
      key={round}
      className="w-full max-w-3xl"
      title="We came unplugged"
      description="Something on our side lost power. Drag the plug back into the wall and we'll try that again."
    >
      <Button variant="outline" size="lg" onClick={() => setRound(round + 1)}>Pull it out again</Button>
    </UnpluggedError>
  );
}
