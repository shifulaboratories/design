"use client";

import * as React from "react";
import { Mail, Search } from "lucide-react";
import { FormField } from "@/components/ui/form-field";
import { TextArea, TextField } from "@/components/ui/text-field";

export default function TextFieldDemo() {
  const [q, setQ] = React.useState("Northwind");
  const [msg, setMsg] = React.useState("Leads come in from three forms and get copied into the CRM by hand.");
  return (
    <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
      <FormField label="Search">
        <TextField icon={<Search />} value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Search companies" />
      </FormField>
      <FormField label="Email">
        <TextField icon={<Mail />} type="email" placeholder="you@company.com" />
      </FormField>
      <FormField label="Monthly budget">
        <TextField prefix="$" suffix="USD" inputMode="decimal" defaultValue="4,500" />
      </FormField>
      <FormField label="Password" description="12+ characters.">
        <TextField type="password" defaultValue="correct-horse" autoComplete="new-password" />
      </FormField>
      <FormField label="Headline" className="sm:col-span-2">
        <TextField maxLength={60} showCount defaultValue="Ops that run themselves" />
      </FormField>
      <FormField label="What slows you down?" className="sm:col-span-2">
        <TextArea autoGrow maxLength={280} showCount value={msg} onChange={(e) => setMsg(e.target.value)} />
      </FormField>
    </div>
  );
}
