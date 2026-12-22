"use client";

import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-grid";
import { PipelineBoard } from "@/components/ui/deal-pipeline";
import { MetricRow, MetricTile } from "@/components/ui/stat-card";

/**
 * Pipeline review: stage totals, deals per stage and the next step on each deal.
 * Built from stat-card, deal-pipeline, data-grid and badge.
 */

type NextStep = { deal: string; step: string; owner: string; value: string; due: string; tone: "danger" | "warning" | "neutral" };

const nextSteps: NextStep[] = [
  { deal: "Okafor Builders", step: "Send revised proposal", owner: "Rosa Romero", value: "$42,000", due: "2d late", tone: "danger" },
  { deal: "Northwind Studio", step: "Book pricing call", owner: "Jonah Patel", value: "$31,500", due: "Today", tone: "warning" },
  { deal: "Harbor Coffee Co.", step: "Intro to ops lead", owner: "Rosa Romero", value: "$18,000", due: "Thu", tone: "neutral" },
];

export default function PipelineReview() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10">
      <div>
        <p className="label text-muted">Sales</p>
        <h1 className="display mt-1 text-3xl">Pipeline review</h1>
      </div>

      <MetricRow>
        <MetricTile
          label="Open pipeline"
          value="1,912,400"
          prefix="$"
          segments={[
            { value: 34, opacity: 0.3, label: "Discovery" },
            { value: 28, opacity: 0.55, label: "Proposal" },
            { value: 22, label: "Negotiation" },
            { value: 16, opacity: 0.75, label: "Verbal" },
          ]}
          footnote="148 deals"
        />
        <MetricTile
          label="Won this quarter"
          value="684,000"
          prefix="$"
          tone="success"
          segments={[
            { value: 68, label: "Won" },
            { value: 32, tone: "muted", label: "To target" },
          ]}
          footnote="68% of target"
        />
      </MetricRow>

      <PipelineBoard
        lateAfter={21}
        activeColumn={1}
        columns={[
          { title: "Discovery", count: 52, total: "$650K", items: [{ name: "Harbor Coffee Co.", amount: "$18,000", age: 4 }, { name: "Linden Dental", amount: "$9,600", age: 12 }] },
          { title: "Proposal", count: 41, total: "$535K", items: [{ name: "Okafor Builders", amount: "$42,000", age: 26 }, { name: "Elm Court HOA", amount: "$7,200", age: 3 }] },
          { title: "Negotiation", count: 33, total: "$421K", items: [{ name: "Northwind Studio", amount: "$31,500", age: 9 }] },
          { title: "Won", count: 22, total: "$684K", tone: "success", items: [{ name: "Brightline Solar", amount: "$64,000", done: true }] },
        ]}
      />

      <DataTable<NextStep>
        caption="Next steps"
        rows={nextSteps}
        columns={[
          { key: "deal", header: "Deal", render: (r) => <span className="whitespace-nowrap font-medium">{r.deal}</span> },
          { key: "step", header: "Next step", render: (r) => <span className="whitespace-nowrap">{r.step}</span> },
          { key: "owner", header: "Owner", render: (r) => <span className="whitespace-nowrap text-muted">{r.owner}</span> },
          { key: "due", header: "Due", render: (r) => <Badge tone={r.tone}>{r.due}</Badge> },
          { key: "value", header: "Value", align: "right" },
        ]}
      />
    </div>
  );
}
