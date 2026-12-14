"use client";
import * as React from "react";
import { SyncStatus, type SyncConnection, type SyncStatusState } from "@/components/ui/sync-status";
import { SegmentedControl } from "@/components/ui/segmented-control";

const states: { value: SyncStatusState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const initial: SyncConnection[] = [
  { id: "s1", from: "Webflow", to: "HubSpot", object: "Form fills → Contacts", records: 1284, lastSync: "2 min ago", status: "healthy" },
  { id: "s2", from: "HubSpot", to: "QuickBooks", object: "Won deals → Invoices", records: 312, lastSync: "1 h ago", status: "error", error: "QuickBooks sign-in expired. Reconnect to resume.", fixHref: "#" },
  { id: "s3", from: "Jobber", to: "HubSpot", object: "Jobs and visits", direction: "two-way", records: 4120, lastSync: "5 min ago", status: "healthy" },
  { id: "s4", from: "Calendly", to: "HubSpot", object: "Bookings → Meetings", records: 96, lastSync: "Mar 1", status: "paused" },
];

export default function SyncStatusDemo() {
  const [state, setState] = React.useState<SyncStatusState>("ready");
  const [syncs, setSyncs] = React.useState(initial);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <SyncStatus
        state={state}
        syncs={syncs}
        connectHref="#"
        onRetry={() => setState("ready")}
        onSync={(id) =>
          setTimeout(() => setSyncs((all) => all.map((s) => (s.id === id ? { ...s, status: "healthy", error: undefined, lastSync: "just now" } : s))), 1400)
        }
      />
    </div>
  );
}
