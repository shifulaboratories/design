import { Lock, Server, ShieldCheck } from "lucide-react";
import { TrustChips } from "@/components/ui/trust-chips";

export default function TrustChipsDemo() {
  return (
    <TrustChips
      items={[
        { icon: <Server />, strong: "Hosted in the US" },
        { icon: <ShieldCheck />, strong: "No AI training", rest: "on your data" },
        { icon: <Lock />, strong: "Open source", rest: "MIT" },
      ]}
    />
  );
}
