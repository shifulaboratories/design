import { ArrowDown, CalendarDays, ChartNoAxesColumn, FileText, Inbox, KanbanSquare, Receipt, Users, type LucideIcon } from "lucide-react";
import { CylinderCarousel } from "@/components/ui/cylinder-carousel";

const templates: { icon: LucideIcon; title: string; note: string }[] = [
  { icon: Users, title: "CRM", note: "Contacts and deals" },
  { icon: CalendarDays, title: "Booking", note: "Calendar and reminders" },
  { icon: FileText, title: "Quotes", note: "Priced from your rates" },
  { icon: KanbanSquare, title: "Jobs", note: "Every stage on a board" },
  { icon: Receipt, title: "Invoices", note: "Sent and chased for you" },
  { icon: Inbox, title: "Inbox", note: "Calls, texts and email" },
  { icon: ChartNoAxesColumn, title: "Reports", note: "What made money" },
];

export default function CylinderCarouselDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.4"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <CylinderCarousel
        label="Templates"
        items={templates.map(({ icon: Icon, title, note }) => ({
          id: title,
          content: (
            <div className="flex h-full flex-col">
              <div className="flex flex-1 items-center justify-center bg-accent text-accent-foreground">
                <Icon aria-hidden className="size-16" strokeWidth={1.25} />
              </div>
              <div className="p-4">
                <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                <p className="text-sm text-muted">{note}</p>
              </div>
            </div>
          ),
        }))}
      />
    </div>
  );
}
