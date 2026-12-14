import { Clock, Leaf, ShieldCheck } from "lucide-react";
import { AssuranceChips } from "@/components/ui/assurance-chips";
import { BentoFeatures } from "@/components/ui/bento-features";
import { CompareTable } from "@/components/ui/compare-table";
import { CtaBanner } from "@/components/ui/cta-banner";
import { Faq } from "@/components/ui/faq";
import { FloatingNav } from "@/components/ui/floating-nav";
import { LogoCloud } from "@/components/ui/logo-cloud";
import { SiteFooter } from "@/components/ui/site-footer";
import { SplitHero } from "@/components/ui/split-hero";
import { Steps } from "@/components/ui/steps";
import { TestimonialWall } from "@/components/ui/testimonial-wall";

const visits = [
  { name: "Okafor kitchen", stage: "Design approved", days: "2d" },
  { name: "Lindqvist bath", stage: "Tile on order", days: "5d" },
  { name: "Mesa Verde HOA", stage: "Quote sent", days: "9d", late: true },
];

function ProjectPanel() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid gap-1.5 sm:grid-cols-3">
        {[
          ["Projects in progress", "24", "Across 3 crews"],
          ["Average quote turnaround", "1.5 days", "Down from 6"],
          ["Booked for spring", "$412,000", "61 homes"],
        ].map(([label, value, foot]) => (
          <div key={label} className="rounded-ui border border-border bg-surface p-4 text-left shadow-ui">
            <p className="text-xs text-muted">{label}</p>
            <p className="display mt-2 text-2xl tabular-nums">{value}</p>
            <p className="mt-2 text-xs text-muted">{foot}</p>
          </div>
        ))}
      </div>
      <ul className="divide-y divide-border rounded-ui border border-border bg-surface text-left shadow-ui">
        {visits.map((v) => (
          <li key={v.name} className="flex items-center gap-3 px-4 py-3 text-[13px]">
            <span className="min-w-0 flex-1 truncate font-medium">{v.name}</span>
            <span className="hidden text-muted sm:inline">{v.stage}</span>
            <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${v.late ? "bg-warning/12 text-warning" : "bg-surface-2 text-muted"}`}>
              {v.days}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Swatches() {
  return (
    <div className="flex gap-2" aria-hidden>
      {["bg-accent", "bg-accent/60", "bg-accent/30", "bg-surface-2"].map((c) => (
        <span key={c} className={`size-10 rounded-control border border-border ${c}`} />
      ))}
    </div>
  );
}

function BigNumber() {
  return (
    <div className="text-center" aria-hidden>
      <p className="display text-5xl tabular-nums">
        36<span className="text-2xl text-muted"> hrs</span>
      </p>
      <p className="mt-1 text-xs text-muted">from first call to written quote</p>
    </div>
  );
}

/** A marketing page for a renovation business, made only from library parts. */
export function LandingExample() {
  return (
    <div className="min-w-0">
      <div className="pt-4">
        <FloatingNav
          brand="Harbor & Pine"
          items={[
            { label: "Services", hasMenu: true },
            { label: "Our work", href: "#" },
            { label: "Process", href: "#" },
            { label: "About", href: "#" },
          ]}
          login={{ label: "Client login", href: "#" }}
          cta={{ label: "Book a visit", href: "#" }}
        />
      </div>
      <SplitHero
        title={["Kitchens and baths,", "finished when we said."]}
        description="A small renovation team with a written schedule for every job. You get a quote in two days, a project page you can check any time and one person to call."
        cta={{ label: "Book a free visit", href: "#" }}
        footnote="45 minutes at your home. No obligation."
        chips={
          <AssuranceChips
            items={[
              { icon: <ShieldCheck />, tone: "blue", lead: "Licensed", rest: "and fully insured" },
              { icon: <Clock />, tone: "violet", lead: "On-time", rest: "or we pay the difference" },
              { icon: <Leaf />, tone: "green", lead: "Low-waste", rest: "materials recycled" },
            ]}
          />
        }
        visual={<ProjectPanel />}
      />
      <LogoCloud label="Trusted by homeowners in" items={["Portland", "Lake Oswego", "Beaverton", "Tigard", "Milwaukie", "West Linn"]} />
      <BentoFeatures
        eyebrow="Why people pick us"
        title="One team, start to finish."
        titleMuted="No subcontractor roulette."
        description="Design, permits, build and clean-up are all handled by the same crew, so nothing gets lost between handoffs."
        features={[
          { title: "Quotes in two days", body: "We measure on the first visit and send a fixed written quote within 48 hours.", visual: <BigNumber /> },
          { title: "Pick finishes in one sitting", body: "Samples come to you, and your choices go straight onto the order.", span: 2, visual: <Swatches /> },
          { title: "A page for your project", body: "See the schedule, photos and invoices any time, from your phone.", span: 2 },
          { title: "One person to call", body: "Your project lead answers the phone. Every time." },
        ]}
      />
      <CompareTable
        eyebrow="The difference"
        title="Same renovation."
        titleMuted="Far less chasing."
        beforeLabel="The usual way"
        afterLabel="With Harbor & Pine"
        rows={[
          { task: "Getting a quote", before: "Three visits and a two-week wait", after: "One visit, written quote in 48 hours" },
          { task: "Knowing what's next", before: "Calling the contractor for updates", after: "A live project page with the schedule" },
          { task: "Changes mid-job", before: "Verbal agreements and surprise costs", after: "Every change priced and signed before work starts" },
          { task: "Paying", before: "Paper invoices, unclear totals", after: "Itemised invoices tied to finished milestones" },
        ]}
      />
      <Steps
        eyebrow="How it works"
        title="Three steps from first call to finished room."
        steps={[
          { title: "Visit and quote", description: "We measure, listen and send a fixed quote within two days." },
          { title: "Design and schedule", description: "Pick finishes, sign off the plan and get a dated schedule." },
          { title: "Build and hand over", description: "One crew builds it, cleans up and walks you through the finished room." },
        ]}
      />
      <TestimonialWall
        eyebrow="Homeowners"
        title="Finished on time."
        titleMuted="In their words."
        items={[
          { quote: "We knew the finish date before they started, and they hit it. The project page meant I never had to chase anyone.", name: "Priya R.", role: "Kitchen remodel", company: "Lake Oswego", metric: "Finished 2 days early" },
          { quote: "The quote was the price. No surprises, even when we changed the tile halfway through.", name: "Marcus O.", role: "Bathroom", company: "Portland" },
          { quote: "Same crew every day, and they cleaned up every evening. With two kids at home that mattered most.", name: "Elena S.", role: "Kitchen and pantry", company: "Beaverton" },
          { quote: "Booked a visit on Monday, had a written quote on Wednesday.", name: "Tom A.", role: "Ensuite", company: "Tigard", metric: "Quote in 2 days" },
        ]}
      />
      <Faq
        eyebrow="Questions"
        title="Before you book."
        items={[
          { q: "Is the home visit really free?", a: "Yes. We measure, talk through options and send a written quote. There is no fee and no obligation." },
          { q: "Do you handle permits?", a: "We file and track every permit the job needs, and the inspections show up on your project page." },
          { q: "How long does a kitchen take?", a: "Most kitchens take four to six weeks from demolition to hand-over. Your schedule gives exact dates." },
        ]}
      />
      <CtaBanner title="See what your room could be." description="Book a free visit and get a written quote in two days." action={{ label: "Book a visit", href: "#" }} />
      <SiteFooter
        brand="HARBOR & PINE"
        tagline="Kitchen and bath renovation in the Portland area."
        groups={[
          { title: "Services", links: [{ label: "Kitchens", href: "#" }, { label: "Bathrooms", href: "#" }, { label: "Whole-home", href: "#" }] },
          { title: "Company", links: [{ label: "Our work", href: "#" }, { label: "Process", href: "#" }, { label: "About", href: "#" }] },
          { title: "Contact", links: [{ label: "Book a visit", href: "#" }, { label: "Client login", href: "#" }] },
        ]}
        legal="© 2026 Harbor & Pine · An example site made with the Shifu Design Library"
      />
    </div>
  );
}
