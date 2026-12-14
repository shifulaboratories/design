/**
 * Ops dashboard starter kit · Signal theme
 *
 * The internal screen an operations team keeps open all day: queue health,
 * automation runs, a work board, a command bar, a location table and a change log.
 *
 * Use when: building an internal operations or back-office dashboard that staff keep open all day.
 *
 * Install: npx shadcn@latest add https://design.shifulab.com/r/template-ops-dashboard.json
 * Swap the sample data below for your own and wire the arrays to your database.
 */
import { Activity, CalendarPlus, FileText, MapPin, RefreshCw, Send, UserRound } from "lucide-react";
import { ActivityFeed } from "@/components/ui/activity-feed";
import { Badge } from "@/components/ui/badge";
import { CommandSearch } from "@/components/ui/command-search";
import { DataTable } from "@/components/ui/data-table";
import { KanbanBoard } from "@/components/ui/kanban-board";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatCard } from "@/components/ui/stat-card";
import { TaskRows } from "@/components/ui/task-rows";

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
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex h-12 items-center gap-3 border-b border-border px-4">
        <Activity className="size-4 text-accent" />
        <span className="text-sm font-semibold">Clinic ops</span>
        <span className="label hidden text-muted sm:inline">4 locations · live</span>
        <div className="ml-auto">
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

      <main className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-[1fr_340px] [&>*]:min-w-0">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Referrals waiting" value="76" progress={58} segments={10} footer="22 over 5 days" />
            <StatCard label="Oldest referral" value="12" unit="days" tone="warning" progress={80} footer="Riverside · Cardiology" />
            <StatCard label="Booked today" value="412" tone="success" progress={91} footer="91% of chairs filled" />
            <StatCard label="Failed automations" value="2" tone="danger" progress={8} footer="Last 24 hours" />
          </div>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="label text-muted">Automation runs</h2>
              <button type="button" className="label flex items-center gap-1 text-muted hover:text-foreground">
                <RefreshCw className="size-3" /> Retry failed
              </button>
            </div>
            <TaskRows
              className="max-w-none"
              tasks={[
                {
                  title: "Send appointment reminders",
                  meta: "1,204 texts",
                  status: "done",
                  steps: [
                    { title: "Pulled tomorrow's schedule", meta: "4 sites" },
                    { title: "Texts delivered", meta: "1,187 of 1,204" },
                  ],
                },
                { title: "Request records for new referrals", meta: "18 of 31", status: "running", progress: 58 },
                { title: "Sync insurance eligibility", status: "failed", steps: [{ title: "Payer portal timed out after 3 tries", meta: "504" }] },
                { title: "Nightly no-show follow-ups", meta: "at 7:00 pm", status: "queued" },
              ]}
            />
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="label text-muted">Referrals by stage</h2>
            <div className="overflow-x-auto">
              <KanbanBoard
                className="min-w-[720px]"
                columns={[
                  { id: "new", title: "New", total: "31", items: [
                    { id: "1", title: "Rosa Delgado", meta: "Cardiology", age: "1d" },
                    { id: "2", title: "Kwame Asante", meta: "Orthopedics", age: "2d" },
                  ] },
                  { id: "records", title: "Waiting on records", total: "22", items: [
                    { id: "3", title: "Hannah Lindgren", meta: "Dermatology", age: "6d", flag: "late" },
                    { id: "4", title: "Omar Haddad", meta: "Cardiology", age: "3d" },
                  ] },
                  { id: "book", title: "Ready to book", total: "15", items: [
                    { id: "5", title: "Lucia Romano", meta: "Physio", age: "12d", flag: "late" },
                    { id: "6", title: "Ben Okafor", meta: "Orthopedics", age: "1d" },
                  ] },
                  { id: "booked", title: "Booked", total: "8", items: [
                    { id: "7", title: "Mia Shah", meta: "Jan 8 · Eastside", flag: "done" },
                    { id: "8", title: "Jun Kim", meta: "Jan 9 · Downtown", flag: "done" },
                  ] },
                ]}
              />
            </div>
          </section>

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
          <CommandSearch
            placeholder="Jump to a patient, referral or action…"
            groups={[
              {
                label: "Referrals",
                items: [
                  { id: "r1", title: "Lucia Romano", meta: "Physio · waiting 12d", icon: <FileText /> },
                  { id: "r2", title: "Hannah Lindgren", meta: "Dermatology · records requested", icon: <FileText /> },
                ],
              },
              {
                label: "Patients",
                items: [{ id: "p1", title: "Omar Haddad", meta: "DOB 1984 · Riverside", icon: <UserRound /> }],
              },
              {
                label: "Actions",
                items: [
                  { id: "a1", title: "Schedule appointment", icon: <CalendarPlus />, shortcut: ["⌘", "B"], keywords: "book" },
                  { id: "a2", title: "Send records request", icon: <Send />, keywords: "fax email" },
                ],
              },
            ]}
          />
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
