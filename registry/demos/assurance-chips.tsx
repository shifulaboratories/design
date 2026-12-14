import { HeartPulse, LockKeyhole, MapPin, Timer } from "lucide-react";
import { AssuranceChips } from "@/components/ui/assurance-chips";

export default function AssuranceChipsDemo() {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <AssuranceChips
        items={[
          { icon: <LockKeyhole />, tone: "blue", lead: "HIPAA ready", rest: "with a signed BAA" },
          { icon: <MapPin />, tone: "violet", lead: "Data in Canada", rest: "never moved" },
          { icon: <HeartPulse />, tone: "green", lead: "Built with clinics", rest: "since 2019" },
        ]}
      />
      <AssuranceChips
        items={[
          { icon: <Timer />, tone: "amber", lead: "Live in a day", rest: "no migration fees" },
          { icon: <LockKeyhole />, tone: "slate", lead: "SSO", rest: "on every plan" },
        ]}
      />
    </div>
  );
}
