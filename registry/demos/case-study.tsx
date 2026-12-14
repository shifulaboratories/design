import { CaseStudy } from "@/components/ui/case-study";

export default function CaseStudyDemo() {
  return (
    <CaseStudy
      client="Northside Plumbing"
      clientMeta="Residential plumbing · 14 vans"
      title="From sticky notes to a CRM that books its own jobs"
      challenge="Leads came in by phone, text and three web forms. Nobody owned follow-up, and about a third were never called back."
      solution="One intake form feeding a CRM, instant text replies, automatic quote follow-ups and a dispatcher board the office actually uses."
      metrics={[
        { label: "Time to first reply", before: "2 days", after: "12 min", delta: "-99%" },
        { label: "Leads lost to no follow-up", before: "31%", after: "4%", delta: "-27 pts" },
        { label: "Office hours on admin a week", before: "22", after: "6", delta: "-16 hrs" },
      ]}
      quote={{ text: "We stopped losing jobs we'd already paid to win. The phone still rings, but now nothing falls through.", name: "Dana Ortiz", role: "Operations manager" }}
      stack={["HubSpot", "Twilio", "Zapier", "Next.js"]}
      link={{ label: "Read how we built it", href: "#" }}
    />
  );
}
