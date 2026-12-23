"use client";
/**
 * Ops dashboard starter kit · Signal theme
 *
 * The internal screen an operations team keeps open all day: queue health,
 * a work board, automation runs, a location table, a command palette and a change log.
 *
 * Use when: building an internal operations or back-office dashboard that staff keep open all day.
 *
 * Install: npx shadcn@latest add https://design.shifulab.com/r/template-ops-dashboard.json
 * Swap the sample data below for your own and wire the arrays to your database.
 */
import { Activity, CalendarPlus, FileText, MapPin, Search, Send, UserRound } from "lucide-react";
import { ActivityFeed } from "@/components/ui/activity-feed";
import { AutomationRunLog } from "@/components/ui/automation-run-log";
import { Badge } from "@/components/ui/badge";
import { CommandDialog } from "@/components/ui/command-dialog";
import { DataTable } from "@/components/ui/data-grid";
import { PipelineBoard } from "@/components/ui/deal-pipeline";
import { StatCard } from "@/components/ui/stat-card";
import { SegmentedControl } from "@/components/ui/tabs";

type Location = { site: string; waiting: string; booked: string; noShow: string; status: "Healthy" | "Busy" | "Short-staffed" };

const locations: Location[] = [
  { site: "Eastside", waiting: "14", booked: "92%", noShow: "4.1%", status: "Healthy" },
  { site: "Riverside", waiting: "31", booked: "98%", noShow: "6.8%", status: "Busy" },
  { site: "North Hills", waiting: "22", booked: "87%", noShow: "3.2%", status: "Short-staffed" },
  { site: "Downtown", waiting: "9", booked: "81%", noShow: "5.5%", status: "Healthy" },
];

const statusTone = { Healthy: "success", Busy: "warning", "Short-staffed": "danger" } as const;

export default function OpsDashboardPage() {
  return (
    <div className="@container min-h-screen bg-background text-foreground">
      <header className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-1.5">
        <Activity className="size-4 text-accent" />
        <span className="text-sm font-semibold">Clinic ops</span>
        <span className="label hidden text-muted @xl:inline">4 locations · live</span>
        <div className="ml-auto flex items-center gap-2">
          <CommandDialog
            hotkey="k"
            placeholder="Jump to a patient, referral or action…"
            trigger={
              <button
                type="button"
                aria-label="Search"
                className="flex h-8 items-center gap-2 rounded-control border border-border bg-surface px-2.5 text-xs text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Search aria-hidden className="size-3.5" />
                <span className="hidden @xl:inline">Search</span>
                <kbd className="hidden font-mono text-[10px] @xl:inline">⌘K</kbd>
              </button>
            }
            groups={[
              {
                label: "Referrals",
                items: [
                  { id: "r1", label: "Lucia Romano", hint: "Physio · waiting 12d", icon: <FileText /> },
                  { id: "r2", label: "Hannah Lindgren", hint: "Dermatology · records requested", icon: <FileText /> },
                ],
              },
              { label: "Patients", items: [{ id: "p1", label: "Omar Haddad", hint: "Riverside", icon: <UserRound /> }] },
              {
                label: "Actions",
                items: [
                  { id: "a1", label: "Schedule appointment", icon: <CalendarPlus />, keywords: ["book"] },
                  { id: "a2", label: "Send records request", icon: <Send />, keywords: ["fax", "email"] },
                ],
              },
            ]}
          />
          <SegmentedControl
            defaultValue="today"
            options={[
              { value: "today", label: "Today" },
              { value: "week", label: "Week" },
              { value: "month", label: "Month" },
            ]}
          />
        </div>
      </header>

      <main className="grid grid-cols-1 gap-4 p-4 @5xl:grid-cols-[1fr_340px] [&>*]:min-w-0">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-4">
            <StatCard label="Referrals waiting" value="76" progress={58} segments={10} footer="22 over 5 days" />
            <StatCard label="Oldest referral" value="12" unit="days" tone="warning" progress={80} footer="Riverside · Cardiology" />
            <StatCard label="Booked today" value="412" tone="success" progress={91} footer="91% of chairs filled" />
            <StatCard label="Failed automations" value="1" tone="danger" progress={8} footer="Last 24 hours" />
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="label text-muted">Referrals by stage</h2>
            <div className="overflow-x-auto">
              <PipelineBoard
                className="min-w-[720px]"
                lateAfter={5}
                columns={[
                  { title: "New", count: 31, items: [{ name: "Rosa Delgado", amount: "Cardiology", age: 1 }, { name: "Kwame Asante", amount: "Orthopedics", age: 2 }] },
                  { title: "Needs records", count: 22, items: [{ name: "Hannah Lindgren", amount: "Dermatology", age: 6 }, { name: "Omar Haddad", amount: "Cardiology", age: 3 }] },
                  { title: "Ready to book", count: 15, items: [{ name: "Lucia Romano", amount: "Physio", age: 12 }, { name: "Ben Okafor", amount: "Orthopedics", age: 1 }] },
                  { title: "Booked", count: 8, tone: "success", items: [{ name: "Mia Shah", amount: "Jan 8", done: true }, { name: "Jun Kim", amount: "Jan 9", done: true }] },
                ]}
              />
            </div>
          </section>

          <AutomationRunLog
            title="Automation runs"
            runs={[
              {
                id: "r1",
                workflow: "Sync insurance eligibility",
                trigger: "Every hour",
                status: "failed",
                startedAt: "10:30",
                duration: "31s",
                error: "Payer portal timed out after 3 tries.",
                steps: [
                  { name: "Load today's patients", status: "success", duration: "240ms" },
                  { name: "Check payer portal", status: "failed", duration: "30s", detail: "504 timeout" },
                ],
              },
              { id: "r2", workflow: "Request records for new referrals", trigger: "New referral", status: "running", startedAt: "10:12" },
              {
                id: "r3",
                workflow: "Send appointment reminders",
                trigger: "Every day 9:30",
                status: "success",
                startedAt: "09:30",
                duration: "10m",
                steps: [
                  { name: "Pull tomorrow's schedule", status: "success", detail: "4 sites" },
                  { name: "Send texts", status: "success", detail: "1,187 of 1,204 delivered" },
                ],
              },
            ]}
          />

          <DataTable<Location>
            caption="Locations · today"
            rows={locations}
            columns={[
              { key: "site", header: "Location", render: (r) => <span className="flex items-center gap-2 font-medium"><MapPin className="size-3.5 text-muted" />{r.site}</span> },
              { key: "waiting", header: "Waiting", align: "right" },
              { key: "booked", header: "Booked", align: "right" },
              { key: "noShow", header: "No-show", align: "right" },
              { key: "status", header: "Status", render: (r) => <Badge tone={statusTone[r.status]} dot>{r.status}</Badge> },
            ]}
          />
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-ui border border-border bg-surface p-4">
            <h2 className="label mb-3 text-muted">Change log</h2>
            <ActivityFeed
              items={[
                { id: "1", time: "10:31", tone: "danger", title: "Eligibility sync failed", detail: "Payer portal timeout. Retrying at 10:45." },
                { id: "2", time: "10:02", tone: "warning", title: "North Hills marked short-staffed", detail: "2 hygienists out. Overflow sent to Downtown." },
                { id: "3", time: "09:40", tone: "success", title: "Reminder run finished", detail: "1,187 texts delivered, 17 bounced." },
                { id: "4", time: "08:15", tone: "accent", title: "Jo Park changed the intake form", detail: "Added an insurance photo upload." },
              ]}
            />
          </section>
        </aside>
      </main>
    </div>
  );
}
