import { Calendar, ChartColumn, House, Inbox, Search, Settings } from "lucide-react";
import { Dock } from "@/components/ui/dock";

export default function DockDemo() {
  return (
    <div className="flex w-full justify-center pb-6 pt-20">
      <Dock
        defaultActive="Home"
        items={[
          { label: "Home", icon: <House />, className: "bg-primary text-primary-foreground" },
          { label: "Search", icon: <Search /> },
          { label: "Inbox", icon: <Inbox />, badge: 3 },
          { label: "Calendar", icon: <Calendar /> },
          { label: "Reports", icon: <ChartColumn />, className: "bg-accent text-accent-foreground" },
          { label: "Settings", icon: <Settings />, divider: true },
        ]}
      />
    </div>
  );
}
