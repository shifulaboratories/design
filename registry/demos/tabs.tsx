import { Activity, FileText, LayoutDashboard, Settings } from "lucide-react";
import { SegmentedControl, Tabs } from "@/components/ui/tabs";

const panel = (title: string, body: string) => (
  <div className="rounded-ui border border-border bg-surface p-4">
    <p className="font-medium">{title}</p>
    <p className="mt-1 text-muted">{body}</p>
  </div>
);

export default function TabsDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-10">
      <Tabs
        label="Deal sections"
        tabs={[
          { value: "overview", label: "Overview", icon: <LayoutDashboard />, content: panel("Northwind renewal", "Proposal sent Dec 9. Pricing call on Thursday.") },
          { value: "activity", label: "Activity", icon: <Activity />, count: 12, content: panel("12 events", "Emails, calls and stage changes, newest first.") },
          { value: "files", label: "Files", icon: <FileText />, count: 3, content: panel("3 files", "Proposal v3.pdf, MSA draft.docx, Security review.pdf") },
          { value: "settings", label: "Settings", icon: <Settings />, disabled: true, content: null },
        ]}
      />
      <Tabs
        variant="pill"
        label="Report range"
        defaultValue="30d"
        tabs={[
          { value: "7d", label: "7 days", content: panel("Last 7 days", "1,284 sessions · 3.1% conversion") },
          { value: "30d", label: "30 days", content: panel("Last 30 days", "5,920 sessions · 2.8% conversion") },
          { value: "q", label: "Quarter", content: panel("This quarter", "16,402 sessions · 2.9% conversion") },
        ]}
      />
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted">Segmented control, for filters and view switches</p>
        <SegmentedControl
          defaultValue="board"
          options={[
            { value: "board", label: "Board" },
            { value: "list", label: "List" },
            { value: "calendar", label: "Calendar" },
          ]}
        />
      </div>
    </div>
  );
}
