import { AutomationRule } from "@/components/ui/automation-rule";

export default function AutomationRuleDemo() {
  return (
    <AutomationRule
      name="Route big quote requests"
      runs="1,284 runs"
      lastRun="4 min ago"
      steps={[
        { kind: "trigger", app: "Typeform", label: "Quote form submitted", detail: "Commercial jobs form" },
        { kind: "condition", label: "Job value is over $5,000" },
        { kind: "condition", label: "Postcode is in the service area" },
        { kind: "action", app: "HubSpot", label: "Create deal in New lead", detail: "Owner: round robin, sales team" },
        { kind: "action", app: "Slack", label: "Post to #sales-hot", detail: "With the deal link and job notes" },
      ]}
    />
  );
}
