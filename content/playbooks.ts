/**
 * "How we'd build X" case studies. These are worked examples of how Shifu would
 * approach a type of business, not write-ups of real client work. Every page says so.
 */
import type { ServiceKey } from "@/lib/site";

export type Playbook = {
  slug: string;
  /** Who it's for, as a short noun: "a plumbing company". */
  business: string;
  title: string;
  summary: string;
  services: ServiceKey[];
  /** The situation we assume, stated plainly. */
  assumptions: string[];
  problems: { title: string; body: string }[];
  /** Before/after for the same moments in the week. */
  beforeAfter: { moment: string; before: string; after: string }[];
  build: { title: string; body: string }[];
  /** Trigger → steps, written as an automation would run. */
  workflow: { name: string; trigger: string; steps: string[] };
  /** The tools we'd reach for, and why. Generic categories first, examples second. */
  stack: { layer: string; pick: string; why: string }[];
  phases: { when: string; title: string; body: string }[];
  /** What we'd track to know it worked. Targets, not results. */
  measures: string[];
  /** Library parts this plays out with; must exist in the registry. */
  components: string[];
};

export const playbooks: Playbook[] = [
  {
    slug: "plumbing-crm",
    business: "a plumbing company",
    title: "How we'd build a CRM for a plumbing company",
    summary:
      "Calls, web forms and quotes in one pipeline, with dispatch, follow-ups and paid status in the same place. Built for a team that lives on their phones.",
    services: ["crm", "ops", "website"],
    assumptions: [
      "Eight to fifteen technicians, one or two people in the office.",
      "Leads come from phone calls, a website form and Google listings.",
      "Jobs and invoices live in a field-service or accounting tool already.",
    ],
    problems: [
      { title: "Leads go missing after hours", body: "Calls after 5pm hit voicemail, and web forms land in an inbox nobody checks until morning. By then the customer has called someone else." },
      { title: "Quotes go out and nobody chases them", body: "The office sends a quote, then gets busy. There's no list of open quotes, so follow-ups depend on memory." },
      { title: "Nobody can see the week", body: "The owner wants to know what's booked, what's quoted and what's unpaid. Today that means asking three people." },
    ],
    beforeAfter: [
      { moment: "A form comes in at 9pm", before: "Sits in the inbox until 8am.", after: "Customer gets a text in a minute with a booking link; the lead is in the CRM with its source." },
      { moment: "A quote is sent", before: "Filed and forgotten.", after: "A follow-up task appears for day 2 and day 7, and the quote shows in the pipeline by value." },
      { moment: "Monday planning", before: "Phone calls and a whiteboard.", after: "One dashboard: jobs booked, quotes open by age, invoices overdue." },
    ],
    build: [
      { title: "One pipeline", body: "Stages for New, Quoted, Booked, Done and Paid. Every call, form and listing message becomes a record with its source attached." },
      { title: "After-hours capture", body: "Missed calls and form fills get an instant text back with a booking link, so the first reply is never the next morning." },
      { title: "Quote follow-ups", body: "Each sent quote creates follow-up tasks on a schedule, and closes them on its own when the job is booked." },
      { title: "Owner dashboard", body: "Booked revenue this week, open quotes by age, and overdue invoices, pulled from the tools you already use." },
    ],
    workflow: {
      name: "Missed call to booked job",
      trigger: "A call is missed, or a form is submitted, outside office hours",
      steps: [
        "Create or match the contact in the CRM, tagged with the source",
        "Text the customer a booking link and the emergency line",
        "Assign the lead to the on-call person and set a reply-by time",
        "If no reply by 9am, put it at the top of the office queue",
        "When a slot is booked, move the deal to Booked and notify dispatch",
      ],
    },
    stack: [
      { layer: "CRM", pick: "A mainstream CRM, or a light custom one", why: "Pipelines, tasks and texting built in. Custom only if the field-service tool already covers most of it." },
      { layer: "Phone and SMS", pick: "A cloud phone system with an API", why: "Missed-call events are the trigger for the whole flow." },
      { layer: "Glue", pick: "An automation platform or small scripts", why: "Moves data between phone, CRM and field-service tool, with a run log." },
      { layer: "Website", pick: "A fast site with one booking form", why: "Mobile-first, because most of these forms are filled in on a phone." },
    ],
    phases: [
      { when: "Week 1", title: "Map and clean", body: "Sit with the office for a day, list every lead source and import open quotes." },
      { when: "Weeks 2–3", title: "Pipeline and capture", body: "Set up stages, after-hours replies and quote follow-ups. Run alongside the old way." },
      { when: "Week 4", title: "Dashboard and handover", body: "Build the owner view, train the team, and switch off the old spreadsheet." },
    ],
    measures: [
      "Time to first reply on new leads, by hour of day",
      "Share of quotes followed up within 48 hours",
      "Quote-to-booked rate, before and after",
      "Hours a week the office spends on lead admin",
    ],
    components: ["pipeline-board", "metric-tile", "task-queue", "activity-feed"],
  },
  {
    slug: "law-firm-intake",
    business: "a law firm",
    title: "How we'd build client intake for a law firm",
    summary:
      "A guided intake form, a conflict check before anyone calls back, and a consult booked in one pass. Every enquiry gets a clear yes, no or next step.",
    services: ["website", "crm", "ops"],
    assumptions: [
      "A small to mid-size firm with two or three practice areas.",
      "Enquiries arrive by phone, email and a contact form.",
      "A practice-management tool already holds matters and conflicts data.",
    ],
    problems: [
      { title: "Every enquiry starts with twenty minutes of questions", body: "A paralegal calls back to collect basics the form could have asked. Half the time it's outside the firm's practice areas." },
      { title: "Conflict checks happen late", body: "Names get checked after the first call, so staff sometimes spend time on matters the firm can't take." },
      { title: "No view of intake", body: "Partners can't see how many enquiries came in, where from, or how many turned into consults." },
    ],
    beforeAfter: [
      { moment: "Someone fills in the contact form", before: "A free-text box and a phone callback.", after: "A guided form by practice area that asks the right questions and screens out matters the firm doesn't take." },
      { moment: "Before the first call", before: "Conflict check done by hand, sometimes after the call.", after: "Names checked automatically; flagged matches go to a person to review." },
      { moment: "Booking the consult", before: "Email back-and-forth.", after: "Qualified enquiries get a booking link for the right lawyer's calendar." },
    ],
    build: [
      { title: "Guided intake form", body: "Branches by practice area, captures parties and key dates, and explains next steps in plain words." },
      { title: "Conflict screen", body: "Party names are checked against existing matters; anything close goes to a review queue, never straight to a decline." },
      { title: "Consult booking", body: "Qualified enquiries choose a slot with the right lawyer. Others get a polite referral note." },
      { title: "Intake dashboard", body: "Enquiries by source and practice area, time to response and consult conversion." },
    ],
    workflow: {
      name: "Enquiry to booked consult",
      trigger: "An intake form is submitted",
      steps: [
        "Create the enquiry with practice area and parties",
        "Run the conflict check against existing matters",
        "If there's a possible match, send it to the review queue and pause",
        "If clear and in scope, send a booking link for the right lawyer",
        "If out of scope, send the referral note and close the enquiry",
      ],
    },
    stack: [
      { layer: "Form", pick: "A custom form on the firm's site", why: "Branching questions and a clear privacy notice; no third-party form branding." },
      { layer: "Intake records", pick: "The practice-management tool or a CRM", why: "Wherever matters already live, so nothing is entered twice." },
      { layer: "Scheduling", pick: "A calendar tool with per-lawyer links", why: "Consults land on the right calendar with the intake attached." },
      { layer: "Review", pick: "An approval queue", why: "A person always makes the call on possible conflicts." },
    ],
    phases: [
      { when: "Week 1", title: "Questions and rules", body: "Agree intake questions per practice area and what counts as out of scope." },
      { when: "Weeks 2–3", title: "Form, screen and booking", body: "Build the form, wire the conflict check and set up booking per lawyer." },
      { when: "Week 4", title: "Dashboard and review", body: "Launch, review the first fifty enquiries together and tune the questions." },
    ],
    measures: [
      "Staff minutes per enquiry before a consult is booked",
      "Share of enquiries screened before any call",
      "Enquiry-to-consult rate by source",
      "Time from enquiry to booked consult",
    ],
    components: ["approval-card", "entity-list", "week-timeline", "metric-tile"],
  },
  {
    slug: "clinic-booking",
    business: "a physio clinic",
    title: "How we'd build booking and reminders for a physio clinic",
    summary:
      "A site that books straight into the diary, reminders that cut no-shows, and a short waitlist that fills cancelled slots on its own.",
    services: ["website", "ops"],
    assumptions: [
      "Three to six practitioners and one front-desk person.",
      "A practice-management system holds the diary and patient notes.",
      "Most new patients find the clinic on their phone.",
    ],
    problems: [
      { title: "Booking means a phone call", body: "The site lists services but booking means ringing during opening hours, so evening searchers go elsewhere." },
      { title: "No-shows cost a slot a day", body: "Reminders are sent by hand when the desk has time, and a cancelled slot usually stays empty." },
      { title: "Follow-up care drifts", body: "Patients who should book a second session often don't, and nobody notices until much later." },
    ],
    beforeAfter: [
      { moment: "Someone searches at 10pm", before: "Finds a phone number.", after: "Books a first appointment with the right practitioner in under two minutes." },
      { moment: "The day before", before: "Reminders if the desk has time.", after: "A text with confirm and reschedule links goes out on its own." },
      { moment: "A same-day cancellation", before: "The slot stays empty.", after: "The waitlist is offered the slot in order until someone takes it." },
    ],
    build: [
      { title: "Booking-first website", body: "Service pages that each end in a booking widget tied to the real diary." },
      { title: "Reminders", body: "Confirm and reschedule links by text, at times the clinic chooses." },
      { title: "Waitlist fill", body: "Cancelled slots are offered to waitlisted patients one by one, with a short hold." },
      { title: "Care-plan nudges", body: "If a patient hasn't booked their next session by the planned date, the desk gets a task and the patient a gentle reminder." },
    ],
    workflow: {
      name: "Cancellation to filled slot",
      trigger: "An appointment is cancelled less than 24 hours ahead",
      steps: [
        "Find waitlisted patients who fit the slot and practitioner",
        "Text the first one an offer with a 20-minute hold",
        "If they don't take it, move to the next",
        "When taken, book it and confirm to both sides",
        "If unfilled by an hour before, tell the desk",
      ],
    },
    stack: [
      { layer: "Website", pick: "A fast, mobile-first site", why: "Booking is the main job of the site, so it's above the fold on every service page." },
      { layer: "Diary", pick: "The existing practice-management system", why: "No second calendar to keep in sync." },
      { layer: "Messaging", pick: "SMS with two-way replies", why: "Texts get read; email reminders mostly don't." },
      { layer: "Glue", pick: "Small integrations with a run log", why: "So the desk can see what was sent, and when." },
    ],
    phases: [
      { when: "Week 1", title: "Diary rules", body: "Agree appointment types, buffers and reminder timing." },
      { when: "Weeks 2–3", title: "Site and booking", body: "Rebuild service pages around booking and connect the diary." },
      { when: "Week 4", title: "Reminders and waitlist", body: "Turn on reminders, then the waitlist once reminders are trusted." },
    ],
    measures: [
      "No-show rate, before and after",
      "Share of bookings made outside opening hours",
      "Cancelled slots refilled",
      "Front-desk time on reminders each week",
    ],
    components: ["week-timeline", "task-rows", "stat-card", "split-hero"],
  },
  {
    slug: "agency-client-portal",
    business: "a creative agency",
    title: "How we'd build a client portal for a creative agency",
    summary:
      "One link per client for briefs, approvals, files and invoices, so work stops getting lost in email threads and feedback rounds stop doubling.",
    services: ["ops", "website", "crm"],
    assumptions: [
      "A team of ten to thirty running several retainers at once.",
      "Projects live in a project-management tool; files in shared drives.",
      "Approvals happen over email today.",
    ],
    problems: [
      { title: "Approvals hide in email", body: "Clients reply-all with feedback from three people. Nobody is sure which version was approved." },
      { title: "Files are everywhere", body: "Final assets sit in drive folders with unclear names, and clients ask for them again months later." },
      { title: "Account managers spend Fridays on updates", body: "Weekly status emails are written by hand from the project tool." },
    ],
    beforeAfter: [
      { moment: "A draft is ready", before: "Email with an attachment and a deadline in the body.", after: "Posted to the portal; the client approves or comments in one place, and the record is kept." },
      { moment: "A client needs last year's logo", before: "Account manager searches drives.", after: "It's in the portal's asset library, by brand and version." },
      { moment: "Friday update", before: "Written by hand.", after: "Built from the project tool and sent from the portal, with a person checking it first." },
    ],
    build: [
      { title: "Client portal", body: "One login-free link per client, with projects, open approvals, files and invoices." },
      { title: "Approval flow", body: "Each deliverable has one approver, a due date and a version history." },
      { title: "Asset library", body: "Final files filed by brand and version, pulled from the shared drive." },
      { title: "Weekly digest", body: "A draft status email per client, written from the project tool for the account manager to check and send." },
    ],
    workflow: {
      name: "Draft to approved deliverable",
      trigger: "A task is moved to Client review in the project tool",
      steps: [
        "Post the latest version to the client's portal",
        "Notify the named approver with a due date",
        "Collect comments against that version",
        "On approval, file the final asset in the library",
        "Move the task to Done and add it to the weekly digest",
      ],
    },
    stack: [
      { layer: "Portal", pick: "A small custom web app", why: "Branded per agency, and simpler for clients than a guest seat in the project tool." },
      { layer: "Work", pick: "The existing project-management tool", why: "The team keeps working where they work; the portal reads from it." },
      { layer: "Files", pick: "The existing shared drive", why: "The portal indexes it rather than moving everything." },
      { layer: "Billing", pick: "The accounting tool's invoice links", why: "Clients see what's due next to the work it pays for." },
    ],
    phases: [
      { when: "Weeks 1–2", title: "One pilot client", body: "Build the portal around one friendly client's live retainer." },
      { when: "Week 3", title: "Approvals and files", body: "Add version history and the asset library from real feedback." },
      { when: "Week 4", title: "Roll out", body: "Add the digest and move the rest of the clients over." },
    ],
    measures: [
      "Average feedback rounds per deliverable",
      "Time from draft to approval",
      "Account-manager hours on status updates",
      "Client requests for files already delivered",
    ],
    components: ["approval-card", "app-frame", "entity-list", "activity-feed"],
  },
  {
    slug: "wholesale-ops",
    business: "a wholesale distributor",
    title: "How we'd automate order ops for a wholesale distributor",
    summary:
      "Orders from email, portal and phone in one queue, with AI reading purchase orders and people handling only the exceptions.",
    services: ["ops", "crm"],
    assumptions: [
      "A few hundred trade customers, many ordering by emailed PDF.",
      "An ERP or inventory system holds stock and prices.",
      "A small customer-service team keys orders by hand.",
    ],
    problems: [
      { title: "Orders are retyped from PDFs", body: "The team reads each emailed purchase order and keys it into the ERP line by line." },
      { title: "Problems surface late", body: "Out-of-stock lines and price mismatches are found at picking time, not when the order arrives." },
      { title: "Reps can't see account health", body: "Sales reps don't know a customer's ordering has dropped until the quarter is over." },
    ],
    beforeAfter: [
      { moment: "A PO arrives by email", before: "Keyed in by hand, ten minutes each.", after: "Read automatically into a draft order; a person checks only flagged lines." },
      { moment: "A line is out of stock", before: "Found at picking.", after: "Flagged on arrival with alternatives, before the order is confirmed." },
      { moment: "A key account slows down", before: "Noticed at quarter end.", after: "The rep gets a nudge when ordering falls below that account's normal pattern." },
    ],
    build: [
      { title: "Order inbox", body: "Every order, whatever the channel, lands in one queue with its source document attached." },
      { title: "Document reading", body: "AI turns purchase-order PDFs into draft lines, matched to SKUs and price lists, with confidence shown per line." },
      { title: "Exception queue", body: "Only low-confidence lines, stock gaps and price mismatches need a person." },
      { title: "Account signals", body: "A weekly check of each account's ordering against its own history, sent to the right rep." },
    ],
    workflow: {
      name: "Emailed PO to confirmed order",
      trigger: "An email with a purchase order arrives in the orders inbox",
      steps: [
        "Read the PDF into draft order lines with SKU matches",
        "Check stock and price for each line in the ERP",
        "Send any line under the confidence bar, or with a stock or price issue, to the exception queue",
        "When every line is clear, create the order in the ERP",
        "Email the customer a confirmation with expected dispatch",
      ],
    },
    stack: [
      { layer: "Intake", pick: "A shared orders mailbox and the trade portal", why: "Keep the channels customers already use." },
      { layer: "Reading", pick: "An LLM with structured output and a review step", why: "Reads messy PDFs well; a person approves anything uncertain." },
      { layer: "System of record", pick: "The existing ERP", why: "Orders, stock and prices stay where finance expects them." },
      { layer: "Queue", pick: "A small internal tool", why: "One screen for exceptions with the source document side by side." },
    ],
    phases: [
      { when: "Weeks 1–2", title: "Sample and measure", body: "Collect a few hundred real POs and measure reading accuracy before building anything else." },
      { when: "Weeks 3–4", title: "Queue and ERP", body: "Build the exception queue and the ERP write, in shadow mode next to manual entry." },
      { when: "Weeks 5–6", title: "Go live and signals", body: "Switch over account by account, then add the rep nudges." },
    ],
    measures: [
      "Minutes of keying per order",
      "Share of orders with no human touch",
      "Errors caught before picking versus after",
      "Time from PO received to confirmation sent",
    ],
    components: ["cited-answer", "tool-calls", "task-queue", "data-table"],
  },
];

export const getPlaybook = (slug: string) => playbooks.find((p) => p.slug === slug);
