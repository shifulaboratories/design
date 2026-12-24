"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { ThreadStatus, type ThreadState } from "@/components/ui/thread-status";

export default function ThreadStatusDemo() {
  const [status, setStatus] = React.useState<ThreadState>("loading");
  const [ending, setEnding] = React.useState<ThreadState>("success");
  React.useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus(ending), 3200);
    return () => clearTimeout(timer);
  }, [status, ending]);
  const run = (next: ThreadState) => {
    setEnding(next);
    setStatus("loading");
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-7 py-4">
      <ThreadStatus
        status={status}
        size={190}
        label="below"
        labels={{ loading: "Publishing your site", success: "Your site is live", error: "Publishing failed" }}
        className="text-lg font-medium"
      />
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" onClick={() => run("success")} disabled={status === "loading"}>Publish</Button>
        <Button size="sm" variant="outline" onClick={() => run("error")} disabled={status === "loading"}>Publish and fail</Button>
      </div>
      <ul className="w-full divide-y divide-border rounded-ui border border-border bg-surface text-sm">
        {([["Home", "success"], ["Pricing", status], ["Old blog", "error"]] as const).map(([page, state]) => (
          <li key={page} className="flex items-center justify-between gap-3 px-4 py-2.5">
            {page}
            <ThreadStatus status={state} size={22} labels={{ loading: "Publishing", success: "Live", error: "Failed" }} className="flex-row-reverse text-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}
