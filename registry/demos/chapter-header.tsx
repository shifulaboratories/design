import { ChapterHeader } from "@/components/ui/chapter-header";

export default function ChapterHeaderDemo() {
  return (
    <div className="py-12">
      <ChapterHeader
        number="02"
        kicker="Case study"
        title="We rebuilt client intake for a"
        emphasis="twelve-lawyer firm."
        dek="One form, automatic conflict checks and follow-ups that send themselves. Live in three weeks, and the front desk got its mornings back."
        meta={["Legal", "Intake and CRM", "2026"]}
      />
    </div>
  );
}
