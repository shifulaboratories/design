"use client";
import * as React from "react";
import { ContactRecord, type ContactRecordState } from "@/components/ui/contact-record";
import { LeadScoreChip } from "@/components/ui/lead-score-chip";
import { SegmentedControl } from "@/components/ui/segmented-control";

const states: { value: ContactRecordState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

export default function ContactRecordDemo() {
  const [state, setState] = React.useState<ContactRecordState>("ready");
  return (
    <div className="flex w-full max-w-4xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <ContactRecord
        state={state}
        onRetry={() => setState("ready")}
        contact={{
          name: "Maya Chen",
          title: "Head of Operations",
          company: "Northwind Plumbing",
          email: "maya@northwind.co",
          phone: "+1 512 555 0142",
          lifecycle: "Opportunity",
          tags: ["Referral", "Home services", "Austin"],
        }}
        fields={[
          { label: "Owner", value: "Ana Ruiz" },
          { label: "Source", value: "Partner referral" },
          { label: "Lead score", value: <LeadScoreChip score={82} trend={6} size="sm" /> },
          { label: "Last contacted", value: "Today" },
        ]}
        deals={[
          { name: "CRM buildout", stage: "Proposal", amount: "$18,400" },
          { name: "Website rebuild", stage: "Won · Jan", amount: "$9,800", tone: "success" },
        ]}
        activity={[
          { id: "1", kind: "email", title: "Sent proposal v2", detail: "Opened 3 times", time: "2h ago", by: "Ana Ruiz" },
          { id: "2", kind: "meeting", title: "Discovery call", detail: "45 min · notes attached", time: "Yesterday", by: "Ana Ruiz" },
          { id: "3", kind: "automation", title: "Added to 'Warm leads' sequence", time: "Mar 3" },
          { id: "4", kind: "note", title: "Dispatch runs on spreadsheets; wants jobs synced to QuickBooks.", time: "Mar 2", by: "Theo Brandt" },
          { id: "5", kind: "deal", title: "Deal created: CRM buildout", time: "Mar 1" },
        ]}
      />
    </div>
  );
}
