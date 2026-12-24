"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PaperPlaneSend } from "@/components/ui/paper-plane-send";

export default function PaperPlaneSendDemo() {
  // Starts sent, so the preview flies once by itself. In your app, start with false.
  const [sent, setSent] = React.useState(true);
  return (
    <PaperPlaneSend
      sent={sent}
      to="Ana Ruiz"
      message={"Hi Ana,\n\nThe proposal is ready. I kept the scope to the three things we talked about, and we can start on Monday.\n\nPriya"}
    >
      {sent ? (
        <Button variant="outline" onClick={() => setSent(false)}>Write another</Button>
      ) : (
        <Button onClick={() => setSent(true)}>
          <Send aria-hidden className="size-4" /> Send
        </Button>
      )}
    </PaperPlaneSend>
  );
}
