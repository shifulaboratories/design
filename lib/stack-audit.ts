/**
 * The stack-audit quiz behind /tools/stack-audit: questions, scoring and the
 * advice each weak answer turns into. Pure, so it is tested.
 */
import type { ServiceKey } from "./site";

export type AuditOption = {
  label: string;
  /** 0 is the weakest answer, 3 the strongest. */
  score: 0 | 1 | 2 | 3;
  /** What to do about it. Only weak answers (score 0 or 1) need one. */
  fix?: string;
};

export type AuditQuestion = {
  id: string;
  area: ServiceKey;
  question: string;
  options: AuditOption[];
};

export const AUDIT_AREAS: Record<ServiceKey, string> = {
  website: "Website",
  crm: "Leads and CRM",
  ops: "Operations",
};

export const AUDIT_QUESTIONS: AuditQuestion[] = [
  {
    id: "site-edit",
    area: "website",
    question: "When you need to change a line of copy on your website, what happens?",
    options: [
      { label: "We wait on an agency or a freelancer, sometimes for weeks", score: 0, fix: "Move the site to a stack your team can edit, with content in a CMS or plain files and a preview before it goes live." },
      { label: "One person knows how, and it's never quick", score: 1, fix: "Document the edit path and give two more people access, or move content into a CMS so changes don't wait on one person." },
      { label: "Anyone on the team can do it in a page builder", score: 2 },
      { label: "It's in a CMS or repo with previews, done in minutes", score: 3 },
    ],
  },
  {
    id: "site-leads",
    area: "website",
    question: "Where does a lead go after someone fills in a form on your site?",
    options: [
      { label: "An inbox, and someone copies it out by hand", score: 0, fix: "Send form submissions straight into the CRM with the page, source and campaign attached, and alert the owner." },
      { label: "A spreadsheet or a shared inbox we check daily", score: 1, fix: "Route each form to a named owner in a CRM with a response-time target, instead of a shared inbox." },
      { label: "Into the CRM, but without source or page info", score: 2 },
      { label: "Into the CRM with source, owner and an instant reply", score: 3 },
    ],
  },
  {
    id: "site-speed",
    area: "website",
    question: "How does your site do on a phone?",
    options: [
      { label: "Honestly, we haven't checked", score: 0, fix: "Run a phone speed check, then fix the biggest images and scripts first; most lead forms are filled in on a phone." },
      { label: "It works, but it's slow or awkward", score: 1, fix: "Cut page weight, make tap targets bigger and put the main call to action within the first screen on mobile." },
      { label: "It's fine, nothing special", score: 2 },
      { label: "Fast, and built mobile-first", score: 3 },
    ],
  },
  {
    id: "crm-source",
    area: "crm",
    question: "Where is the single, current list of your leads and clients?",
    options: [
      { label: "There isn't one; it's in people's heads and inboxes", score: 0, fix: "Pick one CRM and import every open lead and client into it before adding any automation." },
      { label: "A spreadsheet, plus a few other places", score: 1, fix: "Retire the side spreadsheets and make the CRM the only place a lead or client lives." },
      { label: "A CRM, but people don't keep it up to date", score: 2 },
      { label: "A CRM that everyone uses every day", score: 3 },
    ],
  },
  {
    id: "crm-followup",
    area: "crm",
    question: "How do follow-ups happen after a quote or a first call?",
    options: [
      { label: "When someone remembers", score: 0, fix: "Add follow-up tasks that create themselves at each stage, with a due date and an owner." },
      { label: "Calendar reminders each person sets for themselves", score: 1, fix: "Move reminders into the CRM so a manager can see what's due and nothing leaves with a person." },
      { label: "Tasks in the CRM, set by hand", score: 2 },
      { label: "Sequences and tasks that trigger on their own", score: 3 },
    ],
  },
  {
    id: "crm-pipeline",
    area: "crm",
    question: "Could you say right now how much is in your pipeline, and what's stuck?",
    options: [
      { label: "Not without a few hours of digging", score: 0, fix: "Define four to six deal stages and a dashboard with value per stage and days in stage." },
      { label: "Roughly, from a spreadsheet someone updates", score: 1, fix: "Replace the manual report with a live pipeline view that flags deals past their normal age." },
      { label: "Yes, but it takes a few clicks and some cleanup", score: 2 },
      { label: "Yes, it's on a dashboard", score: 3 },
    ],
  },
  {
    id: "ops-repeat",
    area: "ops",
    question: "How much of your team's week goes to copying data between tools?",
    options: [
      { label: "Hours each, every week", score: 0, fix: "List the top five copy-paste jobs, time them, and automate the biggest one first. The ROI calculator helps size it." },
      { label: "A few hours across the team", score: 1, fix: "Connect the two tools you copy between most, with a sync or a small integration, and check it with a run log." },
      { label: "Not much; most tools are connected", score: 2 },
      { label: "Almost none", score: 3 },
    ],
  },
  {
    id: "ops-approvals",
    area: "ops",
    question: "How do approvals work, for quotes, spend or time off?",
    options: [
      { label: "Messages and email threads; things get lost", score: 0, fix: "Put approvals in one queue with an owner, a due time and a record of who approved what." },
      { label: "A form, but chasing is still manual", score: 1, fix: "Add reminders and an escalation path to the approval form so nothing waits more than a day." },
      { label: "A tool, with some reminders", score: 2 },
      { label: "A queue with rules, reminders and an audit trail", score: 3 },
    ],
  },
  {
    id: "ops-billing",
    area: "ops",
    question: "How do invoices go out and get chased?",
    options: [
      { label: "Made by hand, chased when we notice", score: 0, fix: "Generate invoices from finished jobs or deals, and send reminders on a schedule." },
      { label: "An accounting tool, but chasing is manual", score: 1, fix: "Turn on automatic reminders and connect paid status back to the CRM so sales can see it." },
      { label: "Mostly automatic, with a few gaps", score: 2 },
      { label: "Fully automatic, from job to paid", score: 3 },
    ],
  },
  {
    id: "ops-reporting",
    area: "ops",
    question: "How do you get your weekly numbers?",
    options: [
      { label: "Someone builds a report by hand", score: 0, fix: "Build one live dashboard from the tools you already have, so the weekly report is a link, not a job." },
      { label: "Exports from a few tools, pasted together", score: 1, fix: "Pull the exports into one place on a schedule, so the report builds itself." },
      { label: "Each tool's own dashboards", score: 2 },
      { label: "One dashboard across every tool", score: 3 },
    ],
  },
];

export type AuditAnswers = Record<string, number>;

export type AuditResult = {
  /** 0 to 100. */
  overall: number;
  areas: { key: ServiceKey; title: string; score: number }[];
  /** The weakest area first. */
  weakest: ServiceKey;
  tier: { label: string; summary: string };
  /** Fixes from the weakest answers, worst first, at most five. */
  fixes: { area: ServiceKey; question: string; fix: string }[];
  answered: number;
};

const TIERS = [
  { min: 80, label: "Well run", summary: "Your stack mostly does its job. The wins now are small, targeted automations." },
  { min: 55, label: "Getting there", summary: "The basics are in place, but people are still filling gaps by hand. A few connections would free real time." },
  { min: 30, label: "Held together by people", summary: "Your team is the glue between your tools. That works until someone is out or you grow." },
  { min: 0, label: "Starting out", summary: "There's a lot of time to win back. Start with one source of truth for leads, then automate from there." },
];

export function scoreAudit(answers: AuditAnswers, questions: AuditQuestion[] = AUDIT_QUESTIONS): AuditResult {
  const picked = questions
    .filter((q) => Number.isInteger(answers[q.id]) && q.options[answers[q.id]])
    .map((q) => ({ q, o: q.options[answers[q.id]] }));
  const pct = (xs: { o: AuditOption }[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x.o.score, 0) / (xs.length * 3)) * 100) : 0);

  const areas = (Object.keys(AUDIT_AREAS) as ServiceKey[]).map((key) => ({
    key,
    title: AUDIT_AREAS[key],
    score: pct(picked.filter((p) => p.q.area === key)),
  }));
  const overall = pct(picked);
  const answeredAreas = areas.filter((a) => picked.some((p) => p.q.area === a.key));
  const weakest = [...(answeredAreas.length ? answeredAreas : areas)].sort((a, b) => a.score - b.score)[0].key;
  const fixes = picked
    .filter((p) => p.o.score <= 1 && p.o.fix)
    .sort((a, b) => a.o.score - b.o.score || (a.q.area === weakest ? -1 : 0) - (b.q.area === weakest ? -1 : 0))
    .slice(0, 5)
    .map((p) => ({ area: p.q.area, question: p.q.question, fix: p.o.fix! }));

  return {
    overall,
    areas,
    weakest,
    tier: TIERS.find((t) => overall >= t.min)!,
    fixes,
    answered: picked.length,
  };
}
