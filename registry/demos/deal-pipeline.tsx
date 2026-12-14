"use client";
import * as React from "react";
import { DealPipeline, type DealPipelineState } from "@/components/ui/deal-pipeline";
import { SegmentedControl } from "@/components/ui/segmented-control";

const states: { value: DealPipelineState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const stages = [
  { id: "qualified", title: "Qualified", probability: 0.1 },
  { id: "discovery", title: "Discovery", probability: 0.25 },
  { id: "proposal", title: "Proposal", probability: 0.5 },
  { id: "negotiation", title: "Negotiation", probability: 0.75 },
  { id: "won", title: "Won", probability: 1, won: true },
];

const deals = [
  { id: "d1", name: "Field-service CRM", company: "Northwind Plumbing", amount: 18400, stageId: "proposal", owner: "Ana Ruiz", closeDate: "Mar 28", age: 6 },
  { id: "d2", name: "Intake automation", company: "Calloway Law", amount: 12600, stageId: "discovery", owner: "Theo Brandt", closeDate: "Apr 12", age: 4 },
  { id: "d3", name: "Website rebuild", company: "Mori Dental", amount: 9800, stageId: "qualified", owner: "Ana Ruiz", age: 2 },
  { id: "d4", name: "Ops dashboard", company: "Lindqvist Freight", amount: 26900, stageId: "negotiation", owner: "Priya Raman", closeDate: "Mar 21", age: 27 },
  { id: "d5", name: "HubSpot migration", company: "Achebe Solar", amount: 15200, stageId: "proposal", owner: "Theo Brandt", closeDate: "Apr 2", age: 11 },
  { id: "d6", name: "Booking + reminders", company: "Esposito Clinics", amount: 7400, stageId: "qualified", owner: "Priya Raman", age: 1 },
  { id: "d7", name: "Quote-to-invoice flow", company: "Whitfield HVAC", amount: 21000, stageId: "won", owner: "Ana Ruiz" },
];

export default function DealPipelineDemo() {
  const [state, setState] = React.useState<DealPipelineState>("ready");
  return (
    <div className="flex w-full max-w-5xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <DealPipeline state={state} onRetry={() => setState("ready")} stages={stages} deals={deals} />
    </div>
  );
}
