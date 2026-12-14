import { EntityList } from "@/components/ui/entity-list";
import { MetricRow, MetricTile } from "@/components/ui/metric-tile";
import { PipelineBoard } from "@/components/ui/pipeline-board";
import { TaskQueue } from "@/components/ui/task-queue";

/**
 * Pipeline review: stage totals, deals per stage, the task queue and accounts.
 * Built from metric-tile, pipeline-board, task-queue and entity-list.
 */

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

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <TaskQueue
          title="Next up"
          me="Rosa Romero"
          team={["Rosa Romero", "Jonah Patel"]}
          tasks={[
            { id: "1", title: "Send revised proposal", record: "Okafor Builders", assignee: "Rosa Romero", due: "2d late", dueTone: "overdue", priority: "high" },
            { id: "2", title: "Book pricing call", record: "Northwind Studio", assignee: "Jonah Patel", due: "Today", dueTone: "today", priority: "high" },
            { id: "3", title: "Intro to ops lead", record: "Harbor Coffee Co.", assignee: "Rosa Romero", due: "Thu", priority: "medium" },
          ]}
        />
        <EntityList
          title="Accounts"
          count={148}
          rows={[
            { name: "Okafor Builders", secondary: "Construction · Lagos", value: "$42,000", status: "Late", tone: "warning" },
            { name: "Northwind Studio", secondary: "Design · Seattle", value: "$31,500", status: "Negotiating", tone: "accent" },
            { name: "Brightline Solar", secondary: "Energy · Denver", value: "$64,000", status: "Won", tone: "success" },
          ]}
        />
      </div>
    </div>
  );
}
