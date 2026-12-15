"use client";

import { LeadIntakeForm } from "@/components/ui/lead-intake-form";

export default function LeadIntakeFormDemo() {
  return <LeadIntakeForm onSubmit={() => new Promise((r) => setTimeout(r, 1200))} />;
}
