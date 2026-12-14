import { CalendarPlus, FileText, Send, Stethoscope, UserRound } from "lucide-react";
import { CommandSearch } from "@/components/ui/command-search";

export default function CommandSearchDemo() {
  return (
    <CommandSearch
      placeholder="Search referrals, patients, actions…"
      groups={[
        {
          label: "Referrals",
          items: [
            { id: "r1", title: "Rosa Delgado", meta: "Cardiology · waiting 6d", icon: <Stethoscope /> },
            { id: "r2", title: "Kwame Asante", meta: "Orthopedics · records requested", icon: <Stethoscope /> },
            { id: "r3", title: "Hannah Lindgren", meta: "Dermatology · booked Jan 8", icon: <Stethoscope /> },
          ],
        },
        {
          label: "Patients",
          items: [
            { id: "p1", title: "Omar Haddad", meta: "DOB 1984 · Dr. Feld", icon: <UserRound /> },
            { id: "p2", title: "Lucia Romano", meta: "DOB 1991 · Dr. Okafor", icon: <UserRound /> },
          ],
        },
        {
          label: "Actions",
          items: [
            { id: "a1", title: "New referral", icon: <FileText />, shortcut: ["⌘", "N"], keywords: "create add" },
            { id: "a2", title: "Schedule appointment", icon: <CalendarPlus />, shortcut: ["⌘", "B"], keywords: "book" },
            { id: "a3", title: "Send records request", icon: <Send />, keywords: "fax email" },
          ],
        },
      ]}
    />
  );
}
