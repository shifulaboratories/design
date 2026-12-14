"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { ToastStack, useToasts, type Toast } from "@/components/ui/toast-stack";

const samples: Omit<Toast, "id">[] = [
  { title: "Invite sent", description: "Dana will get an email in a minute.", tone: "success" },
  { title: "Workflow published", description: "New leads now route to the right rep.", tone: "info", action: { label: "View", onClick: () => {} } },
  { title: "Sync failed", description: "HubSpot rejected the token. Reconnect to retry.", tone: "danger" },
  { title: "Report ready", description: "November ops summary, 4 pages.", tone: "info" },
];

export default function ToastStackDemo() {
  const toasts = useToasts({ duration: 0 });
  const n = React.useRef(0);
  const { push } = toasts;
  React.useEffect(() => {
    samples.slice(0, 3).reverse().forEach((s) => push(s));
  }, [push]);
  return (
    <div className="flex min-h-72 w-full flex-col items-center gap-6">
      <Button size="sm" onClick={() => toasts.push(samples[n.current++ % samples.length])}>
        Show a toast
      </Button>
      <ToastStack toasts={toasts.items} onDismiss={toasts.dismiss} />
      <p className="text-xs text-muted">Hover the stack to fan it out.</p>
    </div>
  );
}
