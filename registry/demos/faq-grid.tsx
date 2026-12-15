import { FaqGrid } from "@/components/ui/faq-grid";

export default function FaqGridDemo() {
  return (
    <FaqGrid
      eyebrow="FAQ"
      title="Questions, answered"
      groups={[
        {
          title: "Working together",
          items: [
            { q: "How long does a build take?", a: "Most projects go live in three to six weeks, depending on how many systems need connecting." },
            { q: "Do we need to switch tools?", a: "Usually not. We start with what you already pay for and only suggest a change when it saves real time." },
            { q: "Who owns what you build?", a: "You do. Accounts, code and automations live in your workspace from day one." },
            { q: "What happens after launch?", a: "Thirty days of fixes are included. After that, a light monthly retainer is optional." },
          ],
        },
        {
          title: "Pricing",
          items: [
            { q: "Is it fixed price?", a: "Yes. You get one number after the discovery call, and it doesn't move unless the scope does." },
            { q: "Do you take small projects?", a: "If one automation saves you a few hours a week, it's worth doing. Ask us." },
          ],
        },
      ]}
      contact={{ title: "Still unsure?", description: "Send us the workflow and we'll tell you if it's worth automating.", action: { label: "Email us", href: "#" } }}
    />
  );
}
