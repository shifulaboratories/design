import { PerspectiveMarquee } from "@/components/ui/perspective-marquee";

export default function PerspectiveMarqueeDemo() {
  return (
    <PerspectiveMarquee
      rows={[
        ["Websites", "CRM", "Automation", "Reporting"],
        ["Know the trade", "Pick the tools", "Do the work"],
        ["Fixed price", "Live in weeks", "Yours to keep"],
      ]}
    />
  );
}
