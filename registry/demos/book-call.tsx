import { BookCall } from "@/components/ui/book-call";

export default function BookCallDemo() {
  return (
    <BookCall
      title="Tell us what's slowing you down"
      description="A 30-minute call, no pitch deck. You leave with a short list of what to automate first, whether or not we work together."
      agenda={["Walk through how work moves today", "Spot the two or three biggest time sinks", "A rough scope and price, on the call"]}
      host={{ name: "Sam Rivera", role: "Founder, does every first call" }}
      days={[
        { id: "2026-01-12", label: "Mon", date: "12" },
        { id: "2026-01-13", label: "Tue", date: "13" },
        { id: "2026-01-14", label: "Wed", date: "14", disabled: true },
        { id: "2026-01-15", label: "Thu", date: "15" },
        { id: "2026-01-16", label: "Fri", date: "16" },
      ]}
      slots={["9:00", "10:30", "12:00", "13:30", "15:00", "16:30"]}
      timezone="Times in PT"
      href="#"
    />
  );
}
