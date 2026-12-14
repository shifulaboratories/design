import { ActivityFeed } from "@/components/ui/activity-feed";
import { Badge } from "@/components/ui/badge";
import { EntityList } from "@/components/ui/entity-list";
import { MetricRow, MetricTile } from "@/components/ui/metric-tile";
import { Navbar } from "@/components/ui/navbar";
import { PipelineBoard } from "@/components/ui/pipeline-board";
import { TaskQueue } from "@/components/ui/task-queue";

/** A sales CRM home screen, made only from library parts. */
export function CrmExample() {
  return (
    <div className="min-w-0">
      <Navbar
        brand="Northwind"
        links={[
          { label: "Pipeline", href: "#" },
          { label: "Contacts", href: "#" },
          { label: "Tasks", href: "#" },
          { label: "Reports", href: "#" },
        ]}
        cta={{ label: "New deal", href: "#" }}
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label text-muted">Pipeline · Q4</p>
            <h2 className="display mt-1 text-3xl md:text-4xl">Good morning, Ana.</h2>
          </div>
          <Badge tone="success" dot>
            Synced 2m ago
          </Badge>
        </div>

        <MetricRow>
          <MetricTile
            label="Open pipeline"
            value="1,842,300"
            prefix="$"
            segments={[
              { value: 22, opacity: 0.25, label: "Lead" },
              { value: 28, opacity: 0.45, label: "Qualified" },
              { value: 30, label: "Proposal" },
              { value: 20, opacity: 0.6, label: "Negotiation" },
            ]}
            footnote="214 deals"
            footnoteMuted="across 6 reps"
          />
          <MetricTile
            label="Oldest deal in proposal"
            value="38"
            unit="days"
            tone="warning"
            segments={[
              { value: 76, label: "Waiting" },
              { value: 24, tone: "muted", label: "Remaining" },
            ]}
            marker={60}
            markerLabel="30-day target"
            footnote="Halvorsen Freight"
            footnoteMuted="· $48,000"
          />
          <MetricTile
            label="Won this quarter"
            value="612,400"
            prefix="$"
            tone="success"
            segments={[
              { value: 68, label: "Won" },
              { value: 32, tone: "muted", label: "To goal" },
            ]}
            footnote="41 deals closed"
            footnoteMuted="· $900k goal"
          />
        </MetricRow>

        <div className="overflow-x-auto">
          <PipelineBoard
            className="min-w-[900px]"
            lateAfter={30}
            activeColumn={2}
            columns={[
              {
                title: "Lead",
                count: 88,
                total: "$402K",
                items: [
                  { name: "Brightwater Dental", amount: "$6,400", age: 1 },
                  { name: "Okoro Logistics", amount: "$18,900", age: 4 },
                ],
              },
              {
                title: "Qualified",
                count: 54,
                total: "$516K",
                items: [
                  { name: "Larch & Co", amount: "$12,500", age: 9 },
                  { name: "Pell Street Bakery", amount: "$3,200", age: 15 },
                ],
              },
              {
                title: "Proposal",
                count: 39,
                total: "$552K",
                items: [
                  { name: "Halvorsen Freight", amount: "$48,000", age: 38 },
                  { name: "Mirela Studio", amount: "$9,750", age: 12 },
                ],
              },
              {
                title: "Negotiation",
                count: 33,
                total: "$372K",
                items: [
                  { name: "Quarry Hill Farms", amount: "$22,300", age: 6 },
                  { name: "Tamsin Ortiz CPA", amount: "$7,800", age: 33 },
                ],
              },
              {
                title: "Won",
                count: 41,
                total: "$612K",
                tone: "success",
                items: [
                  { name: "Cedar Row Homes", amount: "$31,000", done: true },
                  { name: "Juniper Clinics", amount: "$27,400", done: true },
                ],
              },
            ]}
          />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
          <EntityList
            title="Contacts"
            count={1284}
            filters={[
              { label: "All", value: "all" },
              { label: "Customers", value: "customer", count: 3 },
              { label: "Prospects", value: "prospect", count: 2 },
            ]}
            showRowActions
            rows={[
              { name: "Ines Halvorsen", secondary: "COO · Halvorsen Freight", value: "$48,000", valueHint: "open", status: "Proposal sent", tone: "accent", group: "prospect" },
              { name: "Dev Okoro", secondary: "Founder · Okoro Logistics", value: "$18,900", valueHint: "open", status: "No reply 6d", tone: "warning", group: "prospect" },
              { name: "Ruth Calloway", secondary: "Owner · Cedar Row Homes", value: "$31,000", valueHint: "won", status: "Customer", tone: "success", group: "customer" },
              { name: "Kenji Mori", secondary: "Ops lead · Juniper Clinics", value: "$27,400", valueHint: "won", status: "Customer", tone: "success", group: "customer" },
              { name: "Marta Alvarez", secondary: "GM · Quarry Hill Farms", value: "$63,100", valueHint: "lifetime", status: "Renewal due", tone: "neutral", group: "customer" },
            ]}
          />
          <div className="flex flex-col gap-6">
            <TaskQueue
              title="Follow-ups"
              me="Ana Ruiz"
              team={["Ana Ruiz", "Jonah Patel", "Mei Lin"]}
              tasks={[
                { id: "1", title: "Chase signed proposal", record: "Halvorsen Freight", assignee: "Ana Ruiz", due: "2d late", dueTone: "overdue", priority: "high" },
                { id: "2", title: "Send revised quote", record: "Tamsin Ortiz CPA", assignee: "Ana Ruiz", due: "Today", dueTone: "today", priority: "high" },
                { id: "3", title: "Book discovery call", record: "Okoro Logistics", assignee: "Jonah Patel", due: "Today", dueTone: "today", priority: "medium" },
                { id: "4", title: "Renewal check-in", record: "Quarry Hill Farms", assignee: "Mei Lin", due: "Thu", priority: "medium" },
                { id: "5", title: "Log onboarding notes", record: "Juniper Clinics", assignee: "Ana Ruiz", due: "Mon", priority: "low", done: true },
              ]}
            />
            <ActivityFeed
              items={[
                { id: "1", time: "09:12", tone: "success", title: <><b className="font-medium">Cedar Row Homes</b> signed</>, detail: "$31,000 · moved to Won by Jonah." },
                { id: "2", time: "08:40", tone: "accent", title: "Proposal opened 3 times", detail: "Halvorsen Freight · last view 12 min ago." },
                { id: "3", time: "Mon", tone: "warning", title: "Okoro Logistics went quiet", detail: "No reply to 2 emails. Follow-up created." },
                { id: "4", time: "Sun", title: "Weekly pipeline report sent", detail: "To 6 reps and the owner." },
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
