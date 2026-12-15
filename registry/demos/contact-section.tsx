"use client";
import * as React from "react";
import { ContactSection, type ContactSectionProps } from "@/components/ui/contact-section";
import { SegmentedControl } from "@/components/ui/segmented-control";

type State = NonNullable<ContactSectionProps["state"]>;
const states: { value: State; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "loading", label: "Sending" },
  { value: "success", label: "Sent" },
  { value: "error", label: "Error" },
];

export default function ContactSectionDemo() {
  const [state, setState] = React.useState<State>("idle");
  return (
    <div className="flex w-full flex-col items-center gap-2 pt-6">
      <SegmentedControl options={states} value={state} onValueChange={setState} />
      <ContactSection
        eyebrow="Contact"
        title="Tell us what's slowing you down"
        description="A short note is enough. We'll reply with a few questions or a time to talk."
        channels={[
          { label: "Email", value: "hello@northwind.studio", href: "#", kind: "email" },
          { label: "Phone", value: "+1 (555) 014-2290", href: "#", kind: "phone" },
          { label: "Response time", value: "Within one working day", kind: "hours" },
        ]}
        topics={["Website", "CRM", "Automation", "Not sure yet"]}
        state={state}
        onSubmit={() => new Promise((r) => setTimeout(r, 900))}
      />
    </div>
  );
}
