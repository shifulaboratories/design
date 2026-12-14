"use client";
import * as React from "react";
import { CompanyProfile, type CompanyProfileProps } from "@/components/ui/company-profile";
import { SegmentedControl } from "@/components/ui/segmented-control";

type State = NonNullable<CompanyProfileProps["state"]>;
const states: { value: State; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

export default function CompanyProfileDemo() {
  const [state, setState] = React.useState<State>("ready");
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <CompanyProfile
        state={state}
        onRetry={() => setState("ready")}
        company={{
          name: "Northwind Plumbing",
          domain: "northwind.co",
          industry: "Home services",
          size: "45 staff",
          location: "Austin, TX",
          health: "good",
          summary: "Customer since 2024 · Owner: Ana Ruiz",
          tags: ["Field service", "Jobber", "QuickBooks"],
        }}
        stats={[
          { label: "Lifetime value", value: "$84K" },
          { label: "Open pipeline", value: "$22K", hint: "2 deals" },
          { label: "Jobs / month", value: "310" },
        ]}
        contacts={[
          { name: "Maya Chen", role: "Head of Ops", href: "#" },
          { name: "Jonah Weller", role: "Owner", href: "#" },
        ]}
      />
    </div>
  );
}
