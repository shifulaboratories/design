"use client";

import * as React from "react";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { FormField } from "@/components/ui/form-field";
import { MultiStepForm } from "@/components/ui/multi-step-form";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";

export default function MultiStepFormDemo() {
  const [name, setName] = React.useState("");
  const [workspace, setWorkspace] = React.useState("");
  const [tried, setTried] = React.useState<Record<string, boolean>>({});
  const id = React.useId();
  return (
    <MultiStepForm
      submitLabel="Create workspace"
      successTitle="Your workspace is ready"
      successMessage="We've emailed your invite links."
      onReset={() => {
        setName("");
        setWorkspace("");
        setTried({});
      }}
      onSubmit={() => new Promise((r) => setTimeout(r, 900))}
      steps={[
        {
          id: "profile",
          title: "Your profile",
          validate: () => {
            setTried((t) => ({ ...t, name: true }));
            return name.trim() ? [] : [{ field: `${id}-name`, message: "Add your name" }];
          },
          content: (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id={`${id}-name`} label="Your name" required error={tried.name && !name.trim() ? "Add your name" : undefined}>
                <TextField value={name} onChange={(e) => setName(e.target.value)} placeholder="Maya Chen" autoComplete="name" />
              </FormField>
              <FormField label="Role" optional>
                <Select placeholder="Choose…" options={["Founder", "Operations", "Sales", "Engineering"]} />
              </FormField>
            </div>
          ),
        },
        {
          id: "workspace",
          title: "Workspace",
          description: "You can rename it later.",
          validate: () => {
            setTried((t) => ({ ...t, workspace: true }));
            return workspace.trim().length >= 3 ? [] : [{ field: `${id}-ws`, message: "Workspace name needs 3 or more characters" }];
          },
          content: (
            <>
              <FormField id={`${id}-ws`} label="Workspace name" required error={tried.workspace && workspace.trim().length < 3 ? "Needs 3 or more characters" : undefined}>
                <TextField value={workspace} onChange={(e) => setWorkspace(e.target.value)} placeholder="Northwind Ops" />
              </FormField>
              <ChoiceGroup type="radio" label="Who can join?" defaultValue="invite" options={[{ value: "invite", label: "Only people I invite" }, { value: "domain", label: "Anyone with my email domain" }]} />
            </>
          ),
        },
        {
          id: "invite",
          title: "Invite your team",
          description: "Optional. Skip it and invite people later.",
          content: (
            <FormField label="Emails" description="Separate with commas.">
              <TextField placeholder="ana@northwind.com, ben@northwind.com" />
            </FormField>
          ),
        },
      ]}
    />
  );
}
