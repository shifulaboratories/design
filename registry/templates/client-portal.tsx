/**
 * Client portal starter kit · Porcelain theme
 *
 * The page a client sees when you share a project: progress this week, decisions
 * waiting on them, answers from the project's documents, invoices and updates.
 *
 * Use when: giving clients a self-serve page for project status, approvals, invoices and questions.
 *
 * Install: npx shadcn@latest add https://design.shifulab.com/r/template-client-portal.json
 * Swap the sample data below for your own and wire the arrays to your database.
 */
import {
  CalendarCheck,
  Download,
  FileText,
  Flag,
  LayoutTemplate,
  MessageSquare,
  Palette,
  Rocket,
  Search,
} from "lucide-react";
import { ActivityFeed } from "@/components/ui/activity-feed";
import { ApprovalCard } from "@/components/ui/approval-card";
import { AvatarStack } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CitedAnswer } from "@/components/ui/cited-answer";
import { DataTable } from "@/components/ui/data-table";
import { Progress } from "@/components/ui/progress";
import { PromptComposer } from "@/components/ui/prompt-composer";
import { WeekTimeline } from "@/components/ui/week-timeline";

const studio = "Northline Studio";
const client = "Harbor Family Dental";

const milestones = [
  { label: "Discovery", done: true },
  { label: "Design", done: true },
  { label: "Build", current: true },
  { label: "Launch" },
];

type Invoice = { number: string; item: string; amount: string; due: string; status: "Paid" | "Due" | "Upcoming" };

const invoices: Invoice[] = [
  { number: "INV-0418", item: "Deposit · Discovery and design", amount: "$6,000", due: "Oct 2", status: "Paid" },
  { number: "INV-0431", item: "Build · Milestone 2 of 3", amount: "$4,500", due: "Dec 20", status: "Due" },
  { number: "INV-0447", item: "Launch and booking integration", amount: "$3,500", due: "Jan 15", status: "Upcoming" },
];

const files = [
  { name: "Homepage design v3.fig", meta: "Figma · Dec 9" },
  { name: "Site map and page list.pdf", meta: "PDF · Nov 18" },
  { name: "Statement of work.pdf", meta: "Signed · Oct 1" },
];

function Header() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 md:px-6">
        <span className="grid size-7 place-items-center rounded-control bg-foreground text-xs font-bold text-background">N</span>
        <span className="text-sm font-semibold">{studio}</span>
        <span className="text-sm text-muted">/</span>
        <span className="truncate text-sm text-muted">{client}</span>
        <nav aria-label="Portal" className="ml-auto hidden items-center gap-1 text-sm md:flex">
          {["Overview", "Files", "Invoices", "Messages"].map((l, i) => (
            <a key={l} href="#" className={i === 0 ? "rounded-pill bg-surface-2 px-3 py-1.5 font-medium" : "rounded-pill px-3 py-1.5 text-muted hover:text-foreground"}>
              {l}
            </a>
          ))}
        </nav>
        <div className="ml-auto md:ml-3">
          <AvatarStack names={["Elena Ruiz", "Tom Achterberg"]} />
        </div>
      </div>
    </header>
  );
}

export default function ClientPortalPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-5 rounded-ui border border-border bg-surface p-5 shadow-ui md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Badge tone="accent" dot>Build</Badge>
                <span className="text-xs text-muted">Launch planned for January 12</span>
              </div>
              <h1 className="display text-2xl md:text-3xl">New website and online booking</h1>
              <p className="max-w-xl text-sm text-muted">
                Everything about your project in one place. Approve work, pay invoices and ask questions here instead of
                digging through email.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <MessageSquare className="size-3.5" /> Message us
              </Button>
              <Button size="sm">
                <CalendarCheck className="size-3.5" /> Book a check-in
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Progress value={62} segments={12} />
            <ol className="grid grid-cols-4 text-xs">
              {milestones.map((m) => (
                <li key={m.label} className={m.current ? "font-medium" : m.done ? "text-foreground" : "text-muted"}>
                  {m.done ? "✓ " : ""}
                  {m.label}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <WeekTimeline
          label="This week on your project"
          current={2}
          days={[
            { day: "Mon", date: "Dec 14", icon: <Palette />, title: "Design signed off", detail: "Homepage and service pages approved." },
            { day: "Tue", date: "Dec 15", icon: <LayoutTemplate />, title: "Pages built", detail: "6 of 9 pages live on the preview link.", delta: { value: "On track", tone: "success" } },
            { day: "Wed", date: "Dec 16", icon: <CalendarCheck />, title: "Booking connected", detail: "Testing with your front-desk calendar.", delta: { value: "Needs you", tone: "warning" } },
            { day: "Thu", date: "Dec 17", icon: <Search />, title: "Speed and SEO pass", detail: "Page titles, local schema, image sizes." },
            { day: "Fri", date: "Dec 18", icon: <Rocket />, title: "Review call", detail: "30 minutes to walk through the preview." },
          ]}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.15fr] [&>*]:min-w-0">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Decisions waiting on you</h2>
              <Badge tone="warning">3 open</Badge>
            </div>
            <ApprovalCard
              questions={[
                { question: "Which booking button text should we use?", options: ["Book a visit", "Request an appointment", "Book online"] },
                { question: "Which services should appear on the homepage?", options: ["Cleanings", "Invisalign", "Implants", "Emergency care"], multiple: true },
                { question: "When can we switch the domain over?", options: ["As soon as it's ready", "A Monday morning", "After our review call"] },
              ]}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Ask about your project</h2>
            <CitedAnswer
              question="What do you still need from us before launch?"
              answer="Two things. Final photos of the new hygiene room are due by December 18 so they can go on the services page [1], and someone with access to your domain registrar needs to approve the DNS change on launch day [2]. Everything else is covered in the build plan [3]."
              sources={[
                { title: "Content checklist.pdf", ref: "item 7", snippet: "Hygiene room photos, landscape, at least 2000px wide." },
                { title: "Launch plan.pdf", ref: "p. 2 · Domain", snippet: "Client approves DNS change; we handle the rest." },
                { title: "Statement of work.pdf", ref: "§3 Scope" },
              ]}
              reviewer={{ name: "Elena Ruiz", role: "Project lead" }}
              timestamp="Dec 14, 9:20 am"
              actions={[{ label: "Flag", icon: <Flag /> }]}
            />
            <PromptComposer placeholder="Ask about scope, dates or invoices…" sources={["Project documents"]} />
          </section>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Invoices</h2>
            <DataTable<Invoice>
              caption="Total $14,000 · $6,000 paid"
              rows={invoices}
              columns={[
                { key: "number", header: "Invoice", render: (r) => <span className="font-mono text-xs">{r.number}</span> },
                { key: "item", header: "For", render: (r) => <span className="font-medium">{r.item}</span> },
                { key: "amount", header: "Amount", align: "right" },
                { key: "due", header: "Due", render: (r) => <span className="text-muted">{r.due}</span> },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <Badge tone={r.status === "Paid" ? "success" : r.status === "Due" ? "warning" : "neutral"} dot>
                      {r.status}
                    </Badge>
                  ),
                },
              ]}
            />
            <ul className="divide-y divide-border rounded-ui border border-border bg-surface shadow-ui">
              {files.map((f) => (
                <li key={f.name} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <FileText className="size-4 text-muted" />
                  <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
                  <span className="hidden text-xs text-muted sm:inline">{f.meta}</span>
                  <a href="#" aria-label={`Download ${f.name}`} className="text-muted hover:text-foreground">
                    <Download className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Updates</h2>
            <div className="rounded-ui border border-border bg-surface p-5 shadow-ui">
              <ActivityFeed
                items={[
                  { id: "1", time: "Today", tone: "accent", title: "Preview link updated", detail: "Services, team and contact pages are ready to look at." },
                  { id: "2", time: "Fri", tone: "success", title: "You approved the homepage design", detail: "Signed off by Dr. Amara Osei." },
                  { id: "3", time: "Dec 9", title: "Homepage design v3 shared", detail: "Changes from your notes on photography and colour." },
                  { id: "4", time: "Dec 2", tone: "success", title: "Invoice INV-0418 paid", detail: "Thank you." },
                ]}
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
