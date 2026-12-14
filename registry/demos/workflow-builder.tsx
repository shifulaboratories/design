"use client";
import * as React from "react";
import { WorkflowBuilder, type WorkflowBuilderState } from "@/components/ui/workflow-builder";
import { SegmentedControl } from "@/components/ui/segmented-control";

const states: { value: WorkflowBuilderState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

export default function WorkflowBuilderDemo() {
  const [state, setState] = React.useState<WorkflowBuilderState>("ready");
  return (
    <div className="flex w-full max-w-4xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <WorkflowBuilder
        key={state}
        state={state}
        onRetry={() => setState("ready")}
        name="New lead follow-up"
        defaultActive
        defaultSteps={[
          { id: "t", kind: "trigger", title: "Form submitted", detail: "Website · Get a quote" },
          { id: "a", kind: "record", title: "Create contact and deal", detail: "CRM · Stage: Qualified" },
          { id: "b", kind: "email", title: "Send welcome email", detail: "Template: Thanks + booking link" },
          { id: "c", kind: "delay", title: "Wait", detail: "2 days" },
          { id: "d", kind: "branch", title: "If no meeting booked", detail: "Otherwise stop" },
          { id: "e", kind: "task", title: "Create call task", detail: "Owner · due in 24h" },
        ]}
      />
    </div>
  );
}
