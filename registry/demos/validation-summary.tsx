import { ValidationSummary } from "@/components/ui/validation-summary";
import { FormField } from "@/components/ui/form-field";
import { TextField } from "@/components/ui/text-field";

export default function ValidationSummaryDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <ValidationSummary
        autoFocus={false}
        errors={[
          { field: "vs-demo-email", message: "Enter a work email, like maya@company.com" },
          { field: "vs-demo-company", message: "Add your company name" },
        ]}
      />
      <FormField id="vs-demo-email" label="Work email" error="Enter a work email, like maya@company.com">
        <TextField type="email" defaultValue="maya@" />
      </FormField>
      <FormField id="vs-demo-company" label="Company" error="Add your company name">
        <TextField />
      </FormField>
    </div>
  );
}
