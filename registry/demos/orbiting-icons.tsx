import { Asterisk, Calendar, ChartNoAxesColumn, CreditCard, Database, FileText, Folder, Headset, Mail, MessageSquare, Phone, Workflow } from "lucide-react";
import { OrbitingIcons } from "@/components/ui/orbiting-icons";

export default function OrbitingIconsDemo() {
  return (
    <OrbitingIcons
      center={<Asterisk aria-label="Shifu" role="img" className="size-1/2 text-accent" />}
      rings={[
        [
          { label: "Email", icon: <Mail /> },
          { label: "Calendar", icon: <Calendar /> },
          { label: "Chat", icon: <MessageSquare /> },
        ],
        [
          { label: "Payments", icon: <CreditCard /> },
          { label: "Files", icon: <Folder /> },
          { label: "Phone", icon: <Phone /> },
          { label: "Automations", icon: <Workflow /> },
        ],
        [
          { label: "Reports", icon: <ChartNoAxesColumn /> },
          { label: "Database", icon: <Database /> },
          { label: "Help desk", icon: <Headset /> },
          { label: "Documents", icon: <FileText /> },
        ],
      ]}
    />
  );
}
