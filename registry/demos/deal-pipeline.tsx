"use client";
import * as React from "react";
import { DealPipeline, PipelineBoard, type DealPipelineState } from "@/components/ui/deal-pipeline";
import { SegmentedControl } from "@/components/ui/tabs";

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
      <p className="mt-6 text-sm text-muted">Read-only board, with chips that warn when a job has waited too long</p>
      <PipelineBoard
        lateAfter={30}
        columns={[
          { title: "Lead", count: 74, total: "$1.18M", items: [{ name: "Ines Okafor", amount: "$14,200", age: 2 }, { name: "Theo Brandt", amount: "$9,800", age: 6 }] },
          { title: "Site survey", count: 52, total: "$964K", items: [{ name: "Priya Raman", amount: "$21,400", age: 11 }, { name: "Jonah Weller", amount: "$17,600", age: 34 }] },
          { title: "Installed", count: 63, total: "$1.31M", tone: "success", items: [{ name: "Ruth Calloway", amount: "$18,600", done: true }, { name: "Kenji Mori", amount: "$15,250", done: true }] },
        ]}
      />
    </div>
  );
}
