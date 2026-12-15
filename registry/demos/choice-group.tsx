import { CalendarClock, Mail, MessageSquare } from "lucide-react";
import { ChoiceGroup, Checkbox } from "@/components/ui/choice-group";

export default function ChoiceGroupDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <ChoiceGroup
        type="radio"
        variant="cards"
        columns={3}
        label="Plan"
        defaultValue="team"
        options={[
          { value: "starter", label: "Starter", description: "1 seat · $0" },
          { value: "team", label: "Team", description: "Up to 10 seats · $49/mo" },
          { value: "scale", label: "Scale", description: "Unlimited · talk to us" },
        ]}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <ChoiceGroup
          type="checkbox"
          label="Notify me by"
          description="Pick up to two."
          max={2}
          defaultValue={["email"]}
          options={[
            { value: "email", label: "Email", icon: <Mail /> },
            { value: "slack", label: "Slack", icon: <MessageSquare /> },
            { value: "digest", label: "Weekly digest", icon: <CalendarClock /> },
          ]}
        />
        <ChoiceGroup
          type="radio"
          label="Meeting length"
          error="Pick a length to see open times"
          options={[
            { value: "15", label: "15 minutes" },
            { value: "30", label: "30 minutes" },
            { value: "60", label: "60 minutes", disabled: true, description: "Booked out this week" },
          ]}
        />
      </div>
      <Checkbox label="Email me product updates" description="About once a month. Unsubscribe any time." defaultChecked />
    </div>
  );
}
