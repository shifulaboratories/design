"use client";
/**
 * LeadIntakeForm: a four-step project intake for a consultancy or agency: who you are, what you
 * need (service cards, the tools you use today, the problem), budget and timing (budget band,
 * ideal start date, attachments), then a review page with edit links and consent. Validates each
 * step with an error summary, and hands `onSubmit` one clean object.
 *
 * Use when: qualifying serious project enquiries before a sales call, where you need scope, stack,
 * budget and timing up front. For a short "contact us" box use lead-capture-form.
 *
 * Usage:
 * ```tsx
 * <LeadIntakeForm
 *   onSubmit={async (lead) => {
 *     await fetch("/api/intake", { method: "POST", body: JSON.stringify(lead) });
 *   }}
 * />
 * ```
 */
import * as React from "react";
import { Database, Globe, Workflow, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormField } from "@/components/ui/form-field";
import { TextArea, TextField } from "@/components/ui/text-field";
import { Select } from "@/components/ui/select";
import { ChoiceGroup, Checkbox, type ChoiceOption } from "@/components/ui/choice-group";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { DatePicker, formatDate } from "@/components/ui/date-picker";
import { FileUpload } from "@/components/ui/file-upload";
import { MultiStepForm } from "@/components/ui/multi-step-form";
import type { ValidationError } from "@/components/ui/validation-summary";

export type LeadIntake = {
  name: string;
  email: string;
  company: string;
  website: string;
  role: string;
  size: string;
  services: string[];
  tools: string[];
  problem: string;
  budget: string;
  start: Date | null;
  files: File[];
  consent: boolean;
};

export type LeadIntakeFormProps = {
  title?: string;
  description?: string;
  services?: ChoiceOption[];
  tools?: ComboboxOption[];
  budgets?: ChoiceOption[];
  sizes?: string[];
  roles?: string[];
  /** Rejects personal email domains like gmail.com. */
  requireWorkEmail?: boolean;
  /** Uploads attachments as they are added; without it files are sent with the form. */
  upload?: (file: File, onProgress: (percent: number) => void) => Promise<void>;
  /** Throw to show the error banner; answers are kept. */
  onSubmit?: (lead: LeadIntake) => void | Promise<unknown>;
  successTitle?: string;
  successMessage?: string;
  privacyHref?: string;
  className?: string;
};

const defaultServices: ChoiceOption[] = [
  { value: "website", label: "Website", description: "New site, rebuild or landing pages", icon: <Globe /> },
  { value: "crm", label: "CRM buildout", description: "Pipelines, fields, reports, migration", icon: <Database /> },
  { value: "automation", label: "Automation", description: "Connect tools, cut manual steps", icon: <Workflow /> },
  { value: "internal-tools", label: "Internal tools", description: "Dashboards, portals, admin apps", icon: <Wrench /> },
];

const defaultTools: ComboboxOption[] = [
  { value: "hubspot", label: "HubSpot", group: "CRM" },
  { value: "salesforce", label: "Salesforce", group: "CRM" },
  { value: "pipedrive", label: "Pipedrive", group: "CRM" },
  { value: "attio", label: "Attio", group: "CRM" },
  { value: "zapier", label: "Zapier", group: "Automation" },
  { value: "make", label: "Make", group: "Automation" },
  { value: "n8n", label: "n8n", group: "Automation" },
  { value: "airtable", label: "Airtable", group: "Data" },
  { value: "notion", label: "Notion", group: "Data" },
  { value: "google-sheets", label: "Google Sheets", group: "Data" },
  { value: "webflow", label: "Webflow", group: "Website" },
  { value: "wordpress", label: "WordPress", group: "Website" },
  { value: "shopify", label: "Shopify", group: "Website" },
  { value: "slack", label: "Slack", group: "Comms" },
];

const defaultBudgets: ChoiceOption[] = [
  { value: "under-5k", label: "Under $5K", description: "A focused fix" },
  { value: "5k-20k", label: "$5K–$20K", description: "One system, done well" },
  { value: "20k-50k", label: "$20K–$50K", description: "A few systems, connected" },
  { value: "50k-plus", label: "$50K+", description: "Ongoing build partner" },
];

const personal = /@(gmail|yahoo|hotmail|outlook|icloud|aol|proton(mail)?)\./i;
const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PROBLEM = 20;

const empty: LeadIntake = {
  name: "",
  email: "",
  company: "",
  website: "",
  role: "",
  size: "",
  services: [],
  tools: [],
  problem: "",
  budget: "",
  start: null,
  files: [],
  consent: false,
};

export function LeadIntakeForm({
  title = "Start a project",
  description = "Four short steps. We reply within one business day with next steps or a few questions.",
  services = defaultServices,
  tools = defaultTools,
  budgets = defaultBudgets,
  sizes = ["Just me", "2–10", "11–50", "51–200", "200+"],
  roles = ["Founder / owner", "Operations", "Sales / RevOps", "Marketing", "Engineering", "Other"],
  requireWorkEmail = true,
  upload,
  onSubmit,
  successTitle = "Thanks, your brief is in",
  successMessage = "We'll read it properly and reply within one business day, usually with a time to talk.",
  privacyHref,
  className,
}: LeadIntakeFormProps) {
  const [v, setV] = React.useState<LeadIntake>(empty);
  const [step, setStep] = React.useState(0);
  // Show a field's error once it was blurred or its step was submitted.
  const [touched, setTouched] = React.useState<Partial<Record<keyof LeadIntake, boolean>>>({});
  const [uploadKey, setUploadKey] = React.useState(0);
  const uid = React.useId();
  const id = (k: keyof LeadIntake) => `${uid}-${k}`;

  const set = <K extends keyof LeadIntake>(k: K, value: LeadIntake[K]) => setV((s) => ({ ...s, [k]: value }));
  const touch = (k: keyof LeadIntake) => () => setTouched((t) => ({ ...t, [k]: true }));

  const errors: Partial<Record<keyof LeadIntake, string>> = {};
  if (!v.name.trim()) errors.name = "Add your name";
  if (!emailOk.test(v.email.trim())) errors.email = "Enter a valid email, like maya@company.com";
  else if (requireWorkEmail && personal.test(v.email)) errors.email = "Use your work email so we can look up your company";
  if (!v.company.trim()) errors.company = "Add your company name";
  if (!v.size) errors.size = "Choose your team size";
  if (!v.services.length) errors.services = "Pick at least one thing we can help with";
  if (v.problem.trim().length < MIN_PROBLEM) errors.problem = `Tell us a little more (at least ${MIN_PROBLEM} characters)`;
  if (!v.budget) errors.budget = "Choose a budget range, even a rough one";
  if (!v.consent) errors.consent = "We need your OK to contact you about this";

  const show = (k: keyof LeadIntake) => (touched[k] ? errors[k] : undefined);
  const check = (keys: (keyof LeadIntake)[]) => (): ValidationError[] => {
    setTouched((t) => ({ ...t, ...Object.fromEntries(keys.map((k) => [k, true])) }));
    return keys.filter((k) => errors[k]).map((k) => ({ field: id(k), message: errors[k] }));
  };

  const labelOf = (list: { value: string; label: React.ReactNode }[], value: string) => list.find((o) => o.value === value)?.label ?? value;
  const review: { step: number; label: string; value: React.ReactNode }[] = [
    { step: 0, label: "Contact", value: `${v.name} · ${v.email}` },
    { step: 0, label: "Company", value: [v.company, v.website, v.size && `${v.size} people`, v.role].filter(Boolean).join(" · ") },
    { step: 1, label: "Needs", value: v.services.map((s) => labelOf(services, s)).reduce<React.ReactNode[]>((a, x, i) => (i ? [...a, ", ", x] : [x]), []) },
    { step: 1, label: "Tools today", value: v.tools.length ? v.tools.map((t) => labelOf(tools, t)).join(", ") : "None listed" },
    { step: 1, label: "The problem", value: v.problem },
    { step: 2, label: "Budget", value: labelOf(budgets, v.budget) },
    { step: 2, label: "Ideal start", value: v.start ? formatDate(v.start) : "Flexible" },
    { step: 2, label: "Files", value: v.files.length ? v.files.map((f) => f.name).join(", ") : "None" },
  ];

  return (
    <MultiStepForm
      className={className}
      title={title}
      description={description}
      step={step}
      onStepChange={setStep}
      submitLabel="Send brief"
      successTitle={successTitle}
      successMessage={successMessage}
      onSubmit={() =>
        onSubmit?.({
          ...v,
          name: v.name.trim(),
          email: v.email.trim(),
          company: v.company.trim(),
          website: v.website.trim(),
          problem: v.problem.trim(),
        })
      }
      onReset={() => {
        setV(empty);
        setTouched({});
        setUploadKey((k) => k + 1);
      }}
      steps={[
        {
          id: "about",
          title: "About you",
          description: "So we know who we're talking to.",
          validate: check(["name", "email", "company", "size"]),
          content: (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id={id("name")} label="Name" required error={show("name")}>
                <TextField autoComplete="name" placeholder="Maya Chen" value={v.name} onChange={(e) => set("name", e.target.value)} onBlur={touch("name")} />
              </FormField>
              <FormField id={id("email")} label="Work email" required error={show("email")}>
                <TextField type="email" autoComplete="email" placeholder="maya@company.com" value={v.email} onChange={(e) => set("email", e.target.value)} onBlur={touch("email")} />
              </FormField>
              <FormField id={id("company")} label="Company" required error={show("company")}>
                <TextField autoComplete="organization" placeholder="Northwind" value={v.company} onChange={(e) => set("company", e.target.value)} onBlur={touch("company")} />
              </FormField>
              <FormField id={id("website")} label="Website" optional>
                <TextField prefix="https://" autoComplete="url" placeholder="northwind.com" value={v.website} onChange={(e) => set("website", e.target.value.replace(/^https?:\/\//, ""))} />
              </FormField>
              <FormField id={id("size")} label="Team size" required error={show("size")}>
                <Select placeholder="Choose…" options={sizes} value={v.size} onChange={(e) => set("size", e.target.value)} onBlur={touch("size")} />
              </FormField>
              <FormField id={id("role")} label="Your role" optional>
                <Select placeholder="Choose…" options={roles} value={v.role} onChange={(e) => set("role", e.target.value)} />
              </FormField>
            </div>
          ),
        },
        {
          id: "needs",
          title: "What you need",
          description: "Rough is fine. We'll dig in on the call.",
          validate: check(["services", "problem"]),
          content: (
            <>
              <ChoiceGroup
                id={id("services")}
                type="checkbox"
                variant="cards"
                label="What can we help with?"
                required
                options={services}
                value={v.services}
                onValueChange={(x) => {
                  set("services", x);
                  touch("services")();
                }}
                error={show("services")}
              />
              <FormField id={id("tools")} label="Tools you use today" optional description="Pick from the list or type your own.">
                <Combobox multiple creatable placeholder="HubSpot, Zapier, Sheets…" options={tools} value={v.tools} onValueChange={(x) => set("tools", x)} />
              </FormField>
              <FormField
                id={id("problem")}
                label="What's slowing you down?"
                required
                description="The process, where it breaks and what it costs you."
                error={show("problem")}
              >
                <TextArea
                  autoGrow
                  rows={3}
                  maxLength={1000}
                  showCount
                  placeholder="Leads come in from three forms and someone copies them into the CRM by hand…"
                  value={v.problem}
                  onChange={(e) => set("problem", e.target.value)}
                  onBlur={touch("problem")}
                />
              </FormField>
            </>
          ),
        },
        {
          id: "scope",
          title: "Budget and timing",
          description: "Helps us suggest the right size of first project.",
          validate: check(["budget"]),
          content: (
            <>
              <ChoiceGroup
                id={id("budget")}
                type="radio"
                variant="cards"
                columns={4}
                label="Budget"
                required
                options={budgets}
                value={v.budget}
                onValueChange={(x) => {
                  set("budget", x);
                  touch("budget")();
                }}
                error={show("budget")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id={id("start")} label="Ideal start date" optional description="Leave empty if you're flexible.">
                  <DatePicker clearable value={v.start} onValueChange={(d) => set("start", d)} disablePast placeholder="Flexible" />
                </FormField>
              </div>
              <FileUpload
                key={uploadKey}
                label="Anything to share?"
                description="A brief, a process map, screenshots. Optional."
                accept=".pdf,.doc,.docx,.csv,.xlsx,image/*"
                maxSize={10 * 1024 * 1024}
                maxFiles={5}
                upload={upload}
                onFilesChange={(files) => set("files", files)}
              />
            </>
          ),
        },
        {
          id: "review",
          title: "Review and send",
          description: "Check it over. You can edit any step.",
          validate: check(["consent"]),
          content: (
            <>
              <dl className="divide-y divide-border overflow-hidden rounded-[calc(var(--radius)*0.8)] border border-border">
                {review.map((r) => (
                  <div key={r.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[8.5rem_1fr_auto] sm:items-start sm:gap-4">
                    <dt className="text-xs font-medium text-muted sm:pt-px">{r.label}</dt>
                    <dd className={cn("min-w-0 text-[13px] break-words text-foreground", r.label === "The problem" && "line-clamp-3 whitespace-pre-line")}>{r.value || "—"}</dd>
                    <dd className="sm:text-right">
                      <button
                        type="button"
                        onClick={() => setStep(r.step)}
                        className="text-xs font-medium text-foreground underline underline-offset-2 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        Edit<span className="sr-only"> {r.label.toLowerCase()}</span>
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
              <Checkbox
                id={id("consent")}
                checked={v.consent}
                onCheckedChange={(x) => {
                  set("consent", x);
                  touch("consent")();
                }}
                error={show("consent")}
                label={
                  <>
                    You can contact me about this project.
                    {privacyHref && (
                      <>
                        {" "}
                        <a href={privacyHref} className="text-muted underline underline-offset-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent">
                          Privacy
                        </a>
                      </>
                    )}
                  </>
                }
              />
            </>
          ),
        },
      ]}
    />
  );
}
