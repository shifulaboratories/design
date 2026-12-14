import { Calendar, FileText, Home, Inbox, Search, Settings, Users } from "lucide-react";
import { FloatingDock } from "@/components/ui/floating-dock";

export default function FloatingDockDemo() {
  return (
    <div className="flex min-h-56 w-full items-end justify-center pb-6">
      <FloatingDock
        defaultActive="Home"
        items={[
          { label: "Home", icon: <Home /> },
          { label: "Search", icon: <Search /> },
          { label: "Inbox", icon: <Inbox />, badge: 3 },
          { label: "Calendar", icon: <Calendar /> },
          { label: "Clients", icon: <Users /> },
          { label: "Docs", icon: <FileText /> },
          { label: "Settings", icon: <Settings /> },
        ]}
      />
    </div>
  );
}
