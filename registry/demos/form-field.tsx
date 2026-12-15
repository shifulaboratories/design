"use client";

import * as React from "react";
import { FormField } from "@/components/ui/form-field";
import { TextField } from "@/components/ui/text-field";

export default function FormFieldDemo() {
  const [email, setEmail] = React.useState("maya@gmail.com");
  return (
    <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
      <FormField label="Full name" description="As it appears on invoices." required>
        <TextField placeholder="Maya Chen" autoComplete="name" />
      </FormField>
      <FormField label="Work email" required error={/@gmail\./.test(email) ? "Use your work email so we can find your company" : undefined}>
        <TextField type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </FormField>
      <FormField label="Subdomain" success="northwind.shifu.app is free">
        <TextField defaultValue="northwind" suffix=".shifu.app" />
      </FormField>
      <FormField label="Workspace ID" description="Set by your admin." optional>
        <TextField defaultValue="ws_48c1" readOnly />
      </FormField>
      <FormField label="Plan" disabled>
        <TextField defaultValue="Team (annual)" />
      </FormField>
      <FormField label="Notes" optional aside={<span>Markdown</span>}>
        <TextField placeholder="Anything we should know" />
      </FormField>
    </div>
  );
}
