import { Asterisk, CreditCard, Mail, MessageSquare, Phone } from "lucide-react";
import { BentoConnect, BentoDial, BentoKeys, BentoSignal, BentoStack, BentoVault, LivingBento } from "@/components/ui/living-bento";

export default function LivingBentoDemo() {
  return (
    <LivingBento
      tiles={[
        { title: "Numbers as they happen", description: "No refresh button, because there is nothing to refresh.", visual: <BentoSignal />, wide: true },
        { title: "Urgent rises", description: "The next thing to do is always in front.", visual: <BentoStack items={["Refund for Ana", "Demo at 2:00", "Invoice overdue", "New lead", "Contract signed"]} /> },
        { title: "Hands on the keyboard", description: "Every action has a shortcut.", visual: <BentoKeys keys={["⌘", "K"]} /> },
        { title: "Everything in one place", description: "Mail, chat, calls and payments.", visual: <BentoConnect sources={[<Mail key="m" />, <MessageSquare key="c" />, <Phone key="p" />, <CreditCard key="b" />]} hub={<Asterisk />} />, wide: true },
        { title: "Locked down", description: "Encrypted before it leaves your screen.", visual: <BentoVault /> },
        { title: "Quick everywhere", description: "Measured from 30 cities.", visual: <BentoDial readings={[38, 24, 46, 19, 31]} unit="milliseconds" />, wide: true },
      ]}
    />
  );
}
