"use client";
import * as React from "react";
import { Inbox, type InboxConversation, type InboxState } from "@/components/ui/inbox";
import { SegmentedControl } from "@/components/ui/segmented-control";

const states: { value: InboxState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const conversations: InboxConversation[] = [
  {
    id: "c1",
    contact: "Maya Chen",
    channel: "email",
    subject: "Quote for the CRM buildout",
    preview: "Can we start the first week of March?",
    time: "9:41",
    unread: true,
    status: "open",
    messages: [
      { id: "m1", from: "them", body: "Hi! Thanks for the proposal. The scope looks right.\n\nCan we start the first week of March?", time: "9:41" },
      { id: "m2", from: "note", author: "Theo Brandt", body: "Kickoff slot on Mar 4 is free. Deposit invoice is ready to send.", time: "9:44" },
    ],
  },
  {
    id: "c2",
    contact: "Sam Achebe",
    channel: "sms",
    preview: "Tech hasn't shown up yet, ETA?",
    time: "9:20",
    unread: true,
    assignee: "Ana Ruiz",
    status: "open",
    messages: [{ id: "m1", from: "them", body: "Tech hasn't shown up yet, ETA?", time: "9:20" }],
  },
  {
    id: "c3",
    contact: "Lena Lindqvist",
    channel: "form",
    subject: "Website form: Get a quote",
    preview: "Team of 40, using spreadsheets for dispatch",
    time: "Mon",
    assignee: "Ana Ruiz",
    status: "open",
    messages: [
      { id: "m1", from: "them", body: "Team of 40, using spreadsheets for dispatch. Budget $20K–$50K.", time: "Mon" },
      { id: "m2", from: "us", author: "Ana Ruiz", body: "Thanks Lena! Here's a link to book a 20-minute call.", time: "Mon" },
    ],
  },
  {
    id: "c4",
    contact: "Kenji Mori",
    channel: "chat",
    preview: "Perfect, thank you!",
    time: "Fri",
    status: "closed",
    messages: [
      { id: "m1", from: "them", body: "Do reminders go out by text too?", time: "Fri" },
      { id: "m2", from: "us", author: "Theo Brandt", body: "Yes, 24 hours and 2 hours before.", time: "Fri" },
      { id: "m3", from: "them", body: "Perfect, thank you!", time: "Fri" },
    ],
  },
];

export default function InboxDemo() {
  const [state, setState] = React.useState<InboxState>("ready");
  return (
    <div className="flex w-full max-w-5xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <Inbox state={state} onRetry={() => setState("ready")} me="Ana Ruiz" conversations={conversations} />
    </div>
  );
}
