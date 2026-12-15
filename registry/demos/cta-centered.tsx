import { CtaCentered } from "@/components/ui/cta-centered";

export default function CtaCenteredDemo() {
  return (
    <CtaCentered
      people={["Maya Chen", "Theo Brandt", "Ada Park"]}
      title="Ready to hand off the busywork?"
      description="Tell us what eats your week. We'll map what can run on its own, and what it would cost to build."
      primary={{ label: "Book a call", href: "#" }}
      secondary={{ label: "See pricing", href: "#" }}
      note="Free 30-minute call. No slides."
    />
  );
}
