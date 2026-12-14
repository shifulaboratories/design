import { CalendarCheck, FileText, Inbox, Receipt, Truck } from "lucide-react";
import { ActivityFeed } from "@/components/ui/activity-feed";
import { ApprovalCard } from "@/components/ui/approval-card";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Navbar } from "@/components/ui/navbar";
import { StatCard } from "@/components/ui/stat-card";
import { TaskRows } from "@/components/ui/task-rows";
import { WeekTimeline } from "@/components/ui/week-timeline";

type Run = { workflow: string; trigger: string; status: "Succeeded" | "Needs review" | "Failed" | "Running"; items: string; time: string };

const runs: Run[] = [
  { workflow: "Invoice from signed work order", trigger: "Work order signed", status: "Succeeded", items: "38", time: "09:14" },
  { workflow: "Dispatch next-day crews", trigger: "Daily · 17:00", status: "Running", items: "12", time: "09:02" },
  { workflow: "Chase unpaid invoices", trigger: "Invoice 14d overdue", status: "Needs review", items: "6", time: "08:30" },
  { workflow: "Sync new customers to accounting", trigger: "Customer created", status: "Succeeded", items: "9", time: "08:11" },
  { workflow: "Parts reorder", trigger: "Stock below minimum", status: "Failed", items: "1", time: "07:45" },
];

const tone = { Succeeded: "success", Running: "accent", "Needs review": "warning", Failed: "danger" } as const;

/** An operations dashboard for automated workflows, made only from library parts. */
export function OpsExample() {
  return (
    <div className="min-w-0">
      <Navbar
        brand="Fieldline Ops"
        links={[
          { label: "Runs", href: "#" },
          { label: "Workflows", href: "#" },
          { label: "Review", href: "#" },
          { label: "Reports", href: "#" },
        ]}
        cta={{ label: "New workflow", href: "#" }}
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label text-muted">Back office · Today</p>
            <h2 className="display mt-1 text-3xl md:text-4xl">412 tasks done before 10 a.m.</h2>
          </div>
          <Badge tone="warning" dot>
            3 need a person
          </Badge>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <StatCard label="Hours saved this week" value="61" unit="hrs" progress={76} segments={10} footer="Goal: 80 hrs a week" />
          <StatCard label="Runs succeeded" value="98.4" unit="%" tone="success" progress={98} footer="1,206 of 1,226 runs" />
          <StatCard label="Waiting on review" value="3" tone="warning" progress={30} segments={10} footer="Oldest: 2h 10m" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
          <div className="flex flex-col gap-3">
            <p className="label text-muted">Running now</p>
            <TaskRows
              tasks={[
                {
                  title: "Invoice from signed work orders",
                  meta: "38 invoices",
                  status: "done",
                  steps: [
                    { title: "Read 38 signed work orders", meta: "PDF" },
                    { title: "Created invoices in accounting", meta: "$41,820" },
                  ],
                },
                { title: "Dispatch next-day crews", meta: "7 of 12", status: "running", progress: 58 },
                { title: "Parts reorder", status: "failed", steps: [{ title: "Supplier portal login expired", meta: "401" }] },
                { title: "Send weekly customer updates", meta: "214 customers", status: "queued" },
              ]}
            />
          </div>
          <div className="flex flex-col gap-3">
            <p className="label text-muted">Needs a person</p>
            <ApprovalCard
              questions={[
                { question: "Send a final reminder to 6 overdue accounts?", options: ["Send all 6", "Only over $1,000", "Hold until Monday"] },
                { question: "Which crews should take the Hale Street job?", options: ["North crew", "East crew", "Split it"], multiple: true },
                { question: "Reorder filters from the backup supplier?", options: ["Yes, reorder", "Wait for main supplier"] },
              ]}
            />
          </div>
        </div>

        <WeekTimeline
          current={3}
          label="What the automations did this week"
          days={[
            { day: "Mon", date: "Dec 8", icon: <Inbox />, title: "Inbox triaged", detail: "312 emails tagged and routed to the right person." },
            { day: "Tue", date: "Dec 9", icon: <FileText />, title: "Work orders read", detail: "Details pulled from PDFs, no re-typing.", delta: { value: "−9 hrs", tone: "success" } },
            { day: "Wed", date: "Dec 10", icon: <Receipt />, title: "Invoices sent same day", detail: "Out the moment a job is signed off.", delta: { value: "+$41.8k billed", tone: "success" } },
            { day: "Thu", date: "Dec 11", icon: <Truck />, title: "Crews dispatched", detail: "Routes planned overnight, texts sent at 6 a.m.", delta: { value: "12 crews", tone: "accent" } },
            { day: "Fri", date: "Dec 12", icon: <CalendarCheck />, title: "Weekly report", detail: "Hours saved and exceptions, in the owner's inbox." },
          ]}
        />

        <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
          <div className="overflow-x-auto">
            <DataTable<Run>
              className="w-full min-w-[560px]"
              caption="Run log · today"
              rows={runs}
              columns={[
                { key: "workflow", header: "Workflow", render: (r) => <span className="font-medium">{r.workflow}</span> },
                { key: "trigger", header: "Trigger", render: (r) => <span className="text-muted">{r.trigger}</span> },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <Badge tone={tone[r.status]} dot className="whitespace-nowrap">
                      {r.status}
                    </Badge>
                  ),
                },
                { key: "items", header: "Items", align: "right" },
                { key: "time", header: "Started", align: "right" },
              ]}
            />
          </div>
          <ActivityFeed
            items={[
              { id: "1", time: "09:14", tone: "success", title: <><b className="font-medium">38 invoices</b> created</>, detail: "From signed work orders, totalling $41,820." },
              { id: "2", time: "08:30", tone: "warning", title: "Overdue reminders paused", detail: "Waiting for approval on 6 accounts." },
              { id: "3", time: "07:45", tone: "danger", title: "Parts reorder failed", detail: "Supplier portal needs a new login." },
              { id: "4", time: "Mon", title: "Workflow edited", detail: "Dispatch cutoff moved to 17:00 by Mei." },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
