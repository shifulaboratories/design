import { BarChart3, Bell, Boxes, CreditCard, FlaskConical, Gauge, Home, Plug, Settings, Users, Zap } from "lucide-react";
import { AppSidebar } from "@/components/ui/app-sidebar";

export default function AppSidebarDemo() {
  return (
    <div className="flex h-[560px] w-full gap-3">
      <AppSidebar
        className="w-[248px] shrink-0"
        workspace={{ name: "Lumen Analytics", plan: "Growth plan · 8 seats", logo: <Zap /> }}
        groups={[
          {
            items: [
              { label: "Home", icon: <Home />, href: "#" },
              { label: "Dashboards", icon: <Gauge />, href: "#", active: true, count: 14 },
              { label: "Reports", icon: <BarChart3 />, href: "#" },
              { label: "Alerts", icon: <Bell />, href: "#", count: 3 },
            ],
          },
          {
            label: "Data",
            items: [
              { label: "Sources", icon: <Plug />, href: "#", count: 9 },
              { label: "Models", icon: <Boxes />, href: "#" },
              { label: "Experiments", icon: <FlaskConical />, href: "#", count: "2 live" },
            ],
          },
          {
            label: "Workspace",
            collapsible: true,
            items: [
              { label: "Members", icon: <Users />, href: "#" },
              { label: "Billing", icon: <CreditCard />, href: "#" },
              { label: "Settings", icon: <Settings />, href: "#" },
            ],
          },
        ]}
        usage={{ label: "Events this month", used: 7_420_000, total: 10_000_000 }}
        user={{ name: "Priya Desai", email: "priya@lumen.dev" }}
      />
      <div aria-hidden className="hidden flex-1 flex-col gap-3 rounded-[calc(var(--radius)+6px)] border border-dashed border-border p-4 sm:flex">
        <div className="h-5 w-40 rounded-md bg-surface-2" />
        <div className="grid grid-cols-3 gap-3">
          <div className="h-24 rounded-ui bg-surface-2" />
          <div className="h-24 rounded-ui bg-surface-2" />
          <div className="h-24 rounded-ui bg-surface-2" />
        </div>
        <div className="flex-1 rounded-ui bg-surface-2/70" />
      </div>
    </div>
  );
}
