import { Faq } from "@/components/ui/faq";

const items = [
  { q: "How long does a build take?", a: "Most projects go live in three to six weeks, depending on how many systems need connecting." },
  { q: "Do we need to switch tools?", a: "Usually not. We start with what you already pay for and only suggest a change when it saves real time." },
  { q: "Who owns what you build?", a: "You do. Accounts, code and automations live in your workspace from day one." },
  { q: "Is it fixed price?", a: "Yes. You get one number after the first call, and it only moves if the scope does." },
];

export default function FaqDemo() {
  return (
    <>
      <Faq title="Before we talk." items={items} />
      <Faq
        layout="grid"
        title="Or show every answer at once."
        items={items}
        contact={{ title: "Still unsure?", description: "Tell us what eats your week and we'll say if it's worth automating.", action: { label: "Email us", href: "#" } }}
      />
    </>
  );
}
