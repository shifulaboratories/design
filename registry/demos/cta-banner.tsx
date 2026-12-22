import { CtaBanner, CtaCentered } from "@/components/ui/cta-banner";

export default function CtaBannerDemo() {
  return (
    <>
      <CtaBanner
        title="Hand off the busywork this week."
        description="One call to map it. A fixed price to build it."
        action={{ label: "Book a call", href: "#" }}
      />
      <CtaCentered
        people={["Maya Chen", "Theo Brandt", "Ada Park"]}
        title="Ready to hand off the busywork?"
        description="Tell us what eats your week. We'll map what can run on its own, and what it would cost to build."
        primary={{ label: "Book a call", href: "#" }}
        secondary={{ label: "See pricing", href: "#" }}
        note="Free 30-minute call. No slides."
      />
    </>
  );
}
