import { Testimonial, TestimonialWall } from "@/components/ui/testimonial-wall";

export default function TestimonialWallDemo() {
  return (
    <>
      <TestimonialWall
        title="Recruiters who switched."
        titleMuted="And never looked back."
        items={[
          {
            quote: "Every candidate, every client note, every interview slot in one view. My Monday standup went from an hour to fifteen minutes.",
            name: "Priya Raman",
            role: "Managing Partner",
            company: "Harbor Talent",
            metric: "Cut onboarding from 9 days to 2",
          },
          {
            quote: "The reminders alone paid for it. Nobody ghosts a finalist anymore because someone forgot to send the feedback.",
            name: "Marcus Oyelaran",
            role: "Senior Recruiter",
            company: "Fieldstone Search",
          },
          {
            quote: "We placed more nurses last quarter with two fewer coordinators. The shortlist builds itself from the job brief.",
            name: "Elena Sokolova",
            role: "Director of Ops",
            company: "Cardinal Health Staffing",
            metric: "+31% placements per coordinator",
          },
          {
            quote: "Clients get a live link to their pipeline. They stopped emailing me for updates within a week.",
            name: "Tom Achterberg",
            role: "Founder",
            company: "Lowland Tech Hiring",
          },
          {
            quote: "Setup took an afternoon. We imported four years of candidates and the duplicates were merged before lunch.",
            name: "Grace Mbeki",
            role: "Operations Lead",
            company: "Kestrel People",
            metric: "18,400 records merged",
          },
          {
            quote: "It feels calm. Dense when I need detail, quiet when I just want to know who to call next.",
            name: "Diego Ferraz",
            role: "Account Manager",
            company: "Northbeam Recruiting",
          },
        ]}
      />
      <Testimonial
        quote="We stopped arguing about which tools to use and got back to the work."
        name="Dana Whitlock"
        role="Partner · Whitlock Capital"
      />
    </>
  );
}
