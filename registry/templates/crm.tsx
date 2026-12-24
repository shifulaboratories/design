"use client";
/**
 * CRM starter kit · Cobalt theme
 *
 * A sales home screen for a service business: headline tiles, a job pipeline,
 * today's follow-ups, recent activity and an accounts list.
 *
 * Use when: starting a CRM or sales dashboard for a small or mid-sized service business.
 *
 * Install: npx shadcn@latest add https://design.shifulab.com/r/template-crm.json
 * Swap the sample data below for your own and wire the arrays to your database.
 */
import {
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Home,
  Inbox,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { ActivityFeed } from "@/components/ui/activity-feed";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-grid";
import { PipelineBoard } from "@/components/ui/deal-pipeline";
import { MetricRow, MetricTile } from "@/components/ui/stat-card";

const company = "Brightwater";
const me = "Maya Ortiz";

const nav = [
  { label: "Home", icon: Home, active: true },
  { label: "Inbox", icon: Inbox, count: 6 },
  { label: "Jobs", icon: BriefcaseBusiness },
  { label: "Customers", icon: Users },
  { label: "Schedule", icon: CalendarDays },
  { label: "Reports", icon: BarChart3 },
];

const pipeline = [
  {
    title: "New lead",
    count: 18,
    total: "$41.2K",
    items: [
      { name: "Dana Whitfield", amount: "$2,400", age: 1 },
      { name: "Oakridge HOA", amount: "$12,800", age: 3 },
    ],
  },
  {
    title: "Quote sent",
    count: 11,
    total: "$63.9K",
    items: [
      { name: "Priya Raman", amount: "$8,600", age: 4 },
      { name: "Hale St. duplex", amount: "$14,250", age: 9 },
    ],
  },
  {
    title: "Scheduled",
    count: 9,
    total: "$38.4K",
    items: [
      { name: "Marco Esposito", amount: "$5,900", age: 2 },
      { name: "Lindqvist farmhouse", amount: "$11,300", age: 6 },
    ],
  },
  {
    title: "Invoiced",
    count: 7,
    total: "$22.1K",
    items: [
      { name: "Ruth Calloway", amount: "$3,150", age: 38 },
      { name: "Kenji Mori", amount: "$1,980", age: 12 },
    ],
  },
  {
    title: "Paid",
    count: 42,
    total: "$118K",
    tone: "success" as const,
    items: [
      { name: "Sam Achebe", amount: "$6,400", done: true },
      { name: "Grace Liang", amount: "$2,750", done: true },
    ],
  },
];

type FollowUp = { task: string; record: string; owner: string; due: string; tone: "danger" | "warning" | "neutral" };

const followUps: FollowUp[] = [
  { task: "Call back about water heater quote", record: "Priya Raman", owner: me, due: "2d late", tone: "danger" },
  { task: "Send revised quote with tankless option", record: "Hale St. duplex", owner: me, due: "Today", tone: "warning" },
  { task: "Confirm crew and parts for Thursday", record: "Lindqvist farmhouse", owner: "Leo Brandt", due: "Today", tone: "warning" },
  { task: "Chase invoice 1042", record: "Ruth Calloway", owner: me, due: "Wed", tone: "neutral" },
];

const activity = [
  { id: "1", time: "10:42", tone: "success" as const, title: <><b className="font-medium">Grace Liang</b> paid invoice 1047</>, detail: "$2,750 by card. Review request queued for tomorrow." },
  { id: "2", time: "10:05", tone: "accent" as const, title: <><b className="font-medium">Oakridge HOA</b> booked a site visit</>, detail: "From the website form. Assigned to Leo." },
  { id: "3", time: "09:18", tone: "warning" as const, title: "Quote for Hale St. duplex opened 3 times", detail: "No reply yet. Worth a call today." },
  { id: "4", time: "Mon", title: "Missed call from (512) 555-0148", detail: "Texted back automatically. New lead created." },
];

type Account = { name: string; about: string; value: string; status: string; tone: "accent" | "success" | "warning" | "danger" | "neutral" };

const accounts: Account[] = [
  { name: "Oakridge HOA", about: "Property manager, 42 units", value: "$12,800", status: "Site visit", tone: "accent" },
  { name: "Hale St. duplex", about: "Landlord, 2 units", value: "$14,250", status: "No reply 3d", tone: "warning" },
  { name: "Ruth Calloway", about: "Homeowner since 2021", value: "$3,150", status: "38d overdue", tone: "danger" },
  { name: "Grace Liang", about: "Repeat homeowner", value: "$9,420", status: "Paid", tone: "success" },
  { name: "Cedar Park Dental", about: "Commercial service plan", value: "$4,800", status: "Renews Jan", tone: "neutral" },
];

function Sidebar() {
  return (
    <aside className="hidden w-56 shrink-0 flex-col gap-6 border-r border-border bg-surface-2 p-3 @4xl:flex">
      <div className="flex items-center gap-2 px-2 pt-1">
        <span className="grid size-7 place-items-center rounded-control bg-accent text-xs font-bold text-accent-foreground">B</span>
        <span className="font-semibold tracking-tight">{company}</span>
      </div>
      <nav aria-label="Workspace" className="flex flex-col gap-0.5">
        {nav.map((n) => (
          <a
            key={n.label}
            href="#"
            className={
              n.active
                ? "flex items-center gap-2.5 rounded-control bg-surface px-2.5 py-1.5 text-sm font-medium shadow-ui"
                : "flex items-center gap-2.5 rounded-control px-2.5 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground"
            }
          >
            <n.icon className="size-4" />
            <span className="flex-1">{n.label}</span>
            {n.count ? <span className="text-xs tabular-nums text-muted">{n.count}</span> : null}
          </a>
        ))}
      </nav>
      <div className="mt-auto flex items-center gap-2 rounded-control px-2 py-1.5">
        <Avatar name={me} size={28} />
        <div className="min-w-0 flex-1 text-xs">
          <p className="truncate font-medium">{me}</p>
          <p className="truncate text-muted">Office manager</p>
        </div>
        <Settings className="size-4 text-muted" />
      </div>
    </aside>
  );
}

export default function CrmPage() {
  return (
    <div className="@container flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-2 border-b border-border bg-surface px-4 @md:gap-3 @3xl:px-6">
          <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-control border border-border bg-surface-2 px-3 text-sm text-muted @3xl:max-w-sm">
            <Search className="size-4 shrink-0" />
            <span className="truncate">Search customers, jobs, invoices…</span>
          </div>
          <button type="button" aria-label="Notifications" className="ml-auto grid size-9 place-items-center rounded-control text-muted hover:bg-surface-2">
            <Bell className="size-4" />
          </button>
          <Button size="sm">
            <Plus className="size-3.5" /> New<span className="hidden @md:inline"> job</span>
          </Button>
        </header>

        <main className="flex flex-col gap-5 p-4 @3xl:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-muted">Monday, December 14</p>
              <h1 className="display text-(length:--type-heading)">Good morning, Maya</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="warning" dot>1 follow-up late</Badge>
              <Badge tone="success" dot>Reply time 11m</Badge>
            </div>
          </div>

          <MetricRow>
            <MetricTile
              label="Open pipeline"
              prefix="$"
              value="165,600"
              segments={[
                { value: 25, opacity: 0.3, label: "New lead" },
                { value: 39, opacity: 0.55, label: "Quote sent" },
                { value: 23, opacity: 0.8, label: "Scheduled" },
                { value: 13, label: "Invoiced" },
              ]}
              footnote="45 jobs"
              footnoteMuted="across 4 stages"
            />
            <MetricTile
              label="Average first reply"
              value="11"
              unit="min"
              tone="success"
              segments={[
                { value: 37, label: "This month" },
                { value: 63, tone: "muted", label: "Target" },
              ]}
              marker={50}
              markerLabel="15 min target"
              footnote="Down from 2h 10m"
              footnoteMuted="since auto-texts"
            />
            <MetricTile
              label="Collected this month"
              prefix="$"
              value="84,300"
              tone="accent"
              segments={[
                { value: 70, label: "Collected" },
                { value: 30, tone: "muted", label: "To goal" },
              ]}
              footnote="$22.1K still invoiced"
              footnoteMuted="· $120K goal"
            />
          </MetricRow>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Jobs by stage</h2>
              <a href="#" className="text-sm text-muted hover:text-foreground">Open board</a>
            </div>
            <div className="overflow-x-auto">
              <PipelineBoard columns={pipeline} lateAfter={30} activeColumn={1} className="min-w-[860px]" />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 @5xl:grid-cols-[1.25fr_1fr] [&>*]:min-w-0">
            <DataTable<FollowUp>
              className="self-start"
              caption="Follow-ups"
              rows={followUps}
              columns={[
                {
                  key: "task",
                  header: "Task",
                  render: (r) => (
                    <div className="min-w-52">
                      <p className="font-medium">{r.task}</p>
                      <p className="text-xs text-muted">{r.record}</p>
                    </div>
                  ),
                },
                { key: "owner", header: "Owner", render: (r) => <Avatar name={r.owner} size={24} /> },
                { key: "due", header: "Due", align: "right", render: (r) => <Badge tone={r.tone}>{r.due}</Badge> },
              ]}
            />
            <section className="rounded-ui border border-border bg-surface p-5 shadow-ui">
              <h2 className="mb-4 font-semibold">Activity</h2>
              <ActivityFeed items={activity} />
            </section>
          </div>

          <DataTable<Account>
            caption="Accounts"
            rows={accounts}
            columns={[
              {
                key: "name",
                header: "Account",
                render: (r) => (
                  <div className="flex items-center gap-2.5">
                    <Avatar name={r.name} size={28} />
                    <span className="whitespace-nowrap font-medium">{r.name}</span>
                  </div>
                ),
              },
              { key: "about", header: "About", render: (r) => <span className="whitespace-nowrap text-muted">{r.about}</span> },
              { key: "status", header: "Status", render: (r) => <Badge tone={r.tone} dot>{r.status}</Badge> },
              { key: "value", header: "Value", align: "right" },
            ]}
          />
        </main>
      </div>
    </div>
  );
}
