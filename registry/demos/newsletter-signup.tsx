"use client";
import * as React from "react";
import { NewsletterSignup, type NewsletterSignupProps } from "@/components/ui/newsletter-signup";
import { SegmentedControl } from "@/components/ui/segmented-control";

type State = NonNullable<NewsletterSignupProps["state"]>;
const states: { value: State; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "loading", label: "Sending" },
  { value: "success", label: "Done" },
  { value: "error", label: "Error" },
];

export default function NewsletterSignupDemo() {
  const [state, setState] = React.useState<State>("idle");
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <SegmentedControl options={states} value={state} onValueChange={setState} />
      <NewsletterSignup
        eyebrow="Newsletter"
        title="One useful automation a week"
        description="Short teardowns of workflows we've rebuilt for real businesses. No fluff."
        state={state}
        onSubscribe={() => new Promise((r) => setTimeout(r, 900))}
      />
      <NewsletterSignup
        variant="band"
        title="Get the CRM migration checklist"
        description="The 40 checks we run before moving a client off spreadsheets."
        buttonLabel="Send it"
        state={state}
        onSubscribe={() => new Promise((r) => setTimeout(r, 900))}
        className="w-full"
      />
    </div>
  );
}
