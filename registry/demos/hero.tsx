import { Hero } from "@/components/ui/hero";
import { StatCard } from "@/components/ui/stat-card";

export default function HeroDemo() {
  return (
    <Hero
      eyebrow="A studio of vertical properties"
      title={["Know the trade.", "Pick the tools.", "Do the work."]}
      description="Most of what looks complicated is just badly packaged. Take one trade at a time, untangle what is already known, and build the tools that let people do the work."
      primary={{ label: "See the properties", href: "#" }}
      secondary={{ label: "How it works", href: "#" }}
      aside={
        <div className="flex flex-col gap-3">
          <StatCard label="Properties" value="08" progress={38} segments={8} />
          <StatCard label="Live now" value="03" tone="success" progress={100} segments={3} />
        </div>
      }
    />
  );
}
