"use client";

import * as React from "react";
import { Combobox } from "@/components/ui/combobox";
import { FormField } from "@/components/ui/form-field";

const owners = [
  { value: "ana", label: "Ana Ruiz", description: "Account executive" },
  { value: "ben", label: "Ben Okafor", description: "Solutions engineer" },
  { value: "chloe", label: "Chloe Martin", description: "Customer success" },
  { value: "dev", label: "Dev Patel", description: "Account executive" },
  { value: "eli", label: "Eli Novak", description: "Out until Jan 6", disabled: true },
];

const tools = [
  { value: "hubspot", label: "HubSpot", group: "CRM" },
  { value: "salesforce", label: "Salesforce", group: "CRM" },
  { value: "attio", label: "Attio", group: "CRM" },
  { value: "zapier", label: "Zapier", group: "Automation" },
  { value: "make", label: "Make", group: "Automation" },
  { value: "airtable", label: "Airtable", group: "Data" },
  { value: "google-sheets", label: "Google Sheets", group: "Data" },
  { value: "slack", label: "Slack", group: "Comms" },
];

export default function ComboboxDemo() {
  const [owner, setOwner] = React.useState<string | null>("ana");
  const [stack, setStack] = React.useState<string[]>(["hubspot", "zapier"]);
  return (
    <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
      <FormField label="Deal owner">
        <Combobox options={owners} value={owner} onValueChange={setOwner} placeholder="Search people" />
      </FormField>
      <FormField label="Tools you use" description="Type to add one that isn't listed.">
        <Combobox multiple creatable options={tools} value={stack} onValueChange={setStack} />
      </FormField>
      <FormField label="Country" error="Choose a country to see tax fields">
        <Combobox options={["Australia", "Canada", "Germany", "Singapore", "United Kingdom", "United States"].map((c) => ({ value: c, label: c }))} />
      </FormField>
      <FormField label="Project" disabled>
        <Combobox options={[{ value: "q1", label: "Q1 CRM migration" }]} defaultValue="q1" />
      </FormField>
    </div>
  );
}
