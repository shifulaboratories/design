import { Calendar, ChartColumn, CreditCard, FileText, Mail, MessageSquare, Orbit, Users } from "lucide-react";
import { AnimatedBeams } from "@/components/ui/animated-beams";

export default function AnimatedBeamsDemo() {
  return (
    <div className="w-full max-w-3xl">
      <AnimatedBeams
        className="h-[400px]"
        sources={[
          { name: "Forms", icon: <FileText /> },
          { name: "Email", icon: <Mail /> },
          { name: "Chat", icon: <MessageSquare /> },
          { name: "Calendar", icon: <Calendar /> },
        ]}
        hub={{ name: "Atlas", icon: <Orbit /> }}
        targets={[
          { name: "CRM", icon: <Users /> },
          { name: "Billing", icon: <CreditCard /> },
          { name: "Reports", icon: <ChartColumn /> },
        ]}
      />
    </div>
  );
}
