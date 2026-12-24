import { FormField } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default function SelectDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
      <FormField label="Team size">
        <Select placeholder="Choose…" options={["Just me", "2–10", "11–50", "51–200", "200+"]} />
      </FormField>
      <FormField label="Time zone">
        <Select
          defaultValue="America/New_York"
          options={[
            { group: "Americas", options: [{ value: "America/New_York", label: "New York (ET)" }, { value: "America/Chicago", label: "Chicago (CT)" }, { value: "America/Los_Angeles", label: "Los Angeles (PT)" }] },
            { group: "Europe", options: [{ value: "Europe/London", label: "London (GMT)" }, { value: "Europe/Berlin", label: "Berlin (CET)" }] },
          ]}
        />
      </FormField>
      <FormField label="Billing cycle" error="Annual billing needs a company address">
        <Select defaultValue="annual" options={[{ value: "monthly", label: "Monthly" }, { value: "annual", label: "Annual (save 20%)" }]} />
      </FormField>
      <FormField label="Region" description="Fixed after setup." disabled>
        <Select defaultValue="us" options={[{ value: "us", label: "United States" }, { value: "eu", label: "European Union" }]} />
      </FormField>
    </div>
  );
}
