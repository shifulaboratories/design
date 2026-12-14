import { CalendarClock, FileSignature, PhoneCall, Search, UserCheck } from "lucide-react";
import { WeekTimeline } from "@/components/ui/week-timeline";

export default function WeekTimelineDemo() {
  return (
    <WeekTimeline
      className="max-w-5xl"
      current={3}
      label="A recruiter's first week"
      days={[
        { day: "Mon", date: "Jun 9", icon: <Search />, title: "Role brief imported", detail: "Senior nurse, night shift, 3 openings." },
        { day: "Tue", date: "Jun 10", icon: <PhoneCall />, title: "84 candidates screened", detail: "Shortlist ranked by licence and availability.", delta: { value: "+31 qualified", tone: "accent" } },
        { day: "Wed", date: "Jun 11", icon: <CalendarClock />, title: "Interviews booked", detail: "Candidates picked their own slots.", delta: { value: "-15 days", tone: "success" } },
        { day: "Thu", date: "Jun 12", icon: <UserCheck />, title: "Two offers accepted", detail: "References checked the same morning.", delta: { value: "+$12,400", tone: "success" } },
        { day: "Fri", date: "Jun 13", icon: <FileSignature />, title: "Contracts signed", detail: "One opening left, 6 in final round." },
      ]}
    />
  );
}
