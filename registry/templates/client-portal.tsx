"use client";
/**
 * Client portal starter kit · Porcelain theme
 *
 * The page a client sees when you share a project: progress, decisions
 * waiting on them, answers about the project, invoices, files and updates.
 *
 * Use when: giving clients a self-serve page for project status, approvals, invoices and questions.
 *
 * Install: npx shadcn@latest add https://design.shifulab.com/r/template-client-portal.json
 * Swap the sample data below for your own and wire the arrays to your database.
 */
import { CalendarCheck, Download, FileText, MessageSquare } from "lucide-react";
import { ActivityFeed } from "@/components/ui/activity-feed";
import { ApprovalQueue } from "@/components/ui/approval-queue";
import { AvatarStack } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataChat } from "@/components/ui/data-chat";
import { DataTable } from "@/components/ui/data-grid";
import { Progress } from "@/components/ui/progress";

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
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 @3xl:px-6">
        <span className="grid size-7 place-items-center rounded-control bg-foreground text-xs font-bold text-background">N</span>
        <span className="text-sm font-semibold">{studio}</span>
        <span className="hidden text-sm text-muted @md:inline">/</span>
        <span className="hidden truncate text-sm text-muted @md:inline">{client}</span>
        <nav aria-label="Portal" className="ml-auto hidden items-center gap-1 text-sm @3xl:flex">
          {["Overview", "Files", "Invoices", "Messages"].map((l, i) => (
            <a key={l} href="#" className={i === 0 ? "rounded-pill bg-surface-2 px-3 py-1.5 font-medium" : "rounded-pill px-3 py-1.5 text-muted hover:text-foreground"}>
              {l}
            </a>
          ))}
        </nav>
        <div className="ml-auto @3xl:ml-3">
          <AvatarStack names={["Elena Ruiz", "Tom Achterberg"]} />
        </div>
      </div>
    </header>
  );
}

export default function ClientPortalPage() {
  return (
    <div className="@container min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 @3xl:px-6">
        <section className="flex flex-col gap-5 rounded-ui border border-border bg-surface p-5 shadow-ui @3xl:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Badge tone="accent" dot>Build</Badge>
                <span className="text-xs text-muted">Launch planned for January 12</span>
              </div>
              <h1 className="display text-(length:--type-heading)">New website and online booking</h1>
              <p className="max-w-xl text-sm text-muted">
                Everything about your project in one place. Approve work, pay invoices and ask questions here instead of
                digging through email.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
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
            <ol className="grid grid-cols-2 gap-1 text-xs @md:grid-cols-4">
              {milestones.map((m) => (
                <li key={m.label} className={m.current ? "font-medium" : m.done ? "text-foreground" : "text-muted"}>
                  {m.done ? "✓ " : ""}
                  {m.label}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-2 [&>*]:min-w-0">
          <ApprovalQueue
            className="max-w-none self-start"
            title="Decisions waiting on you"
            items={[
              { id: "1", type: "Copy", title: "Use “Book a visit” on the booking button", requester: "Elena Ruiz", age: "4h" },
              { id: "2", type: "Content", title: "Feature Invisalign and implants on the homepage", requester: "Tom Achterberg", age: "1d" },
              { id: "3", type: "Launch", title: "Switch the domain over on January 12", requester: "Elena Ruiz", age: "2d", note: "Takes about an hour. Email keeps working." },
            ]}
          />
          <DataChat
            className="max-w-none"
            title="Ask about your project"
            sources={["Project documents"]}
            placeholder="Ask about scope, dates or invoices…"
            messages={[
              { role: "user", text: "What do you still need from us before launch?" },
              {
                role: "assistant",
                text: "Two things: photos of the new hygiene room by December 18, and someone with access to your domain to approve the change on launch day.",
                meta: "From Content checklist.pdf and Launch plan.pdf",
              },
            ]}
            suggestions={["When is the next invoice due?", "What's left to build?"]}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Invoices</h2>
            <DataTable<Invoice>
              caption="Total $14,000 · $6,000 paid"
              rows={invoices}
              columns={[
                { key: "number", header: "Invoice", render: (r) => <span className="font-mono text-xs">{r.number}</span> },
                { key: "item", header: "For", render: (r) => <span className="inline-block min-w-32 font-medium">{r.item}</span> },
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
                  <span className="hidden text-xs text-muted @xl:inline">{f.meta}</span>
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
                  { id: "5", time: "Today", tone: "warning", title: "Online booking connected", detail: "Now testing with your front-desk calendar." },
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
