import { BookingCalendar } from "@/components/ui/booking-calendar";

const am = ["09:00", "09:30", "10:00", "11:30"];
const pm = ["13:00", "14:30", "15:00", "16:30"];

export default function BookingCalendarDemo() {
  return (
    <BookingCalendar
      title="Free 30-minute workflow audit"
      host="Shifu Lab"
      duration="30 min · Video call"
      timezone="Eastern Time"
      month="2026-12"
      today="2026-12-14"
      slots={{
        "2026-12-15": [...am, ...pm],
        "2026-12-16": pm,
        "2026-12-17": am,
        "2026-12-18": ["10:00", "14:30"],
        "2026-12-21": [...am, ...pm],
        "2026-12-22": am,
        "2026-12-29": pm,
        "2026-12-30": am,
        "2027-01-05": [...am, ...pm],
        "2027-01-06": pm,
      }}
    />
  );
}
