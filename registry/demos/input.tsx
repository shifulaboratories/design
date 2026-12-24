"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Field, FormField, Input, TextArea, TextField } from "@/components/ui/input";

export default function InputDemo() {
  const [email, setEmail] = React.useState("maya@gmail.com");
  const [q, setQ] = React.useState("Northwind");
  return (
    <div className="grid w-full max-w-2xl gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
      <Field label="Full name" hint="As it appears on invoices.">
        <Input placeholder="Maya Chen" autoComplete="name" />
      </Field>
      <FormField label="Search" description="Company or contact.">
        <TextField icon={<Search />} value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} />
      </FormField>
      <FormField label="Work email" required error={/@gmail\./.test(email) ? "Use your work email so we can find your company" : undefined}>
        <TextField type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </FormField>
      <FormField label="Subdomain" success="northwind.example.com is free">
        <TextField defaultValue="northwind" suffix=".example.com" />
      </FormField>
      <FormField label="What slows you down?" optional className="col-span-full">
        <TextArea autoGrow maxLength={280} showCount defaultValue="Leads come in from three forms and get copied into the CRM by hand." />
      </FormField>
    </div>
  );
}
