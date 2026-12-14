"use client";
import { LeadCaptureForm } from "@/components/ui/lead-capture-form";

export default function LeadCaptureFormDemo() {
  return (
    <LeadCaptureForm
      title="Work with us"
      description="Tell us about your stack. We reply within one business day."
      interests={["Website", "CRM buildout", "Workflow automation", "Internal tools"]}
      privacyHref="#"
      onSubmit={(values) =>
        new Promise((resolve, reject) =>
          // Demo: a company called "fail" shows the error state.
          setTimeout(() => (values.company.toLowerCase() === "fail" ? reject(new Error("Our server didn't respond.")) : resolve(values)), 1100),
        )
      }
    />
  );
}
