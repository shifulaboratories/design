"use client";
import * as React from "react";
import { AutomationRunLog, RunHealth, type AutomationRun, type AutomationRunLogState, type RunDay } from "@/components/ui/automation-run-log";
import { SegmentedControl } from "@/components/ui/tabs";

const states: { value: AutomationRunLogState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const initial: AutomationRun[] = [
  {
    id: "r1",
    workflow: "Paid invoice → mark deal won",
    trigger: "Stripe · invoice.paid",
    status: "failed",
    startedAt: "09:42",
    duration: "1.8s",
    steps: [
      { name: "Match customer by email", status: "success", duration: "210ms" },
      { name: "Find open deal", status: "success", duration: "340ms" },
      { name: "Update deal stage to Won", status: "failed", duration: "1.2s", detail: "HubSpot returned 400" },
      { name: "Post in #wins", status: "skipped" },
    ],
    error: "Property 'closedate' is required when moving a deal to Closed Won.",
  },
  { id: "r2", workflow: "New lead → CRM + welcome email", trigger: "Webflow · Contact form", status: "running", startedAt: "09:41" },
  {
    id: "r3",
    workflow: "New lead → CRM + welcome email",
    trigger: "Webflow · Contact form",
    status: "success",
    startedAt: "09:12",
    duration: "2.4s",
    steps: [
      { name: "Create or update contact", status: "success", duration: "380ms" },
      { name: "Score lead", status: "success", duration: "90ms", detail: "Score 74 · Warm" },
      { name: "Send welcome email", status: "success", duration: "1.6s" },
    ],
  },
  { id: "r4", workflow: "Daily overdue-job digest", trigger: "Every weekday 08:00", status: "success", startedAt: "08:00", duration: "4.1s" },
  { id: "r5", workflow: "Missed call → text back", trigger: "Twilio · call.missed", status: "skipped", startedAt: "07:55", duration: "120ms", steps: [{ name: "Outside business hours", status: "skipped" }] },
  { id: "r6", workflow: "Paid invoice → mark deal won", trigger: "Stripe · invoice.paid", status: "success", startedAt: "Yesterday", duration: "1.6s" },
];

const days = (s: string): RunDay[] => s.split("").map((c) => (c === "o" ? "ok" : c === "p" ? "partial" : c === "f" ? "failed" : "idle"));

export default function AutomationRunLogDemo() {
  const [state, setState] = React.useState<AutomationRunLogState>("ready");
  const [runs, setRuns] = React.useState(initial);
  return (
    <div className="flex w-full max-w-3xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <AutomationRunLog
        state={state}
        runs={runs}
        onReload={() => setState("ready")}
        onRetry={(id) =>
          setTimeout(
            () => setRuns((rs) => rs.map((r) => (r.id === id ? { ...r, status: "success", error: undefined, steps: r.steps?.map((s) => ({ ...s, status: "success" as const })) } : r))),
            1200,
          )
        }
      />
      <RunHealth
        className="mt-3"
        workflows={[
          { name: "Lead routing", meta: "Webflow → HubSpot", runs: 1284, history: days("oooooooooooooooooooooooooooooo") },
          { name: "Invoice reminders", meta: "QuickBooks → Gmail", runs: 912, history: days("ooooo.ooooo.ooooo.oooop.ooooo.") },
          { name: "Job closeout sync", meta: "Jobber → QuickBooks", runs: 406, history: days("oooooooooooooooooopffpoooooooo") },
        ]}
      />
    </div>
  );
}
