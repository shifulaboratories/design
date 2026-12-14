import { RunHealth, type RunDay } from "@/components/ui/run-health";

const h = (s: string): RunDay[] => s.split("").map((c) => (c === "o" ? "ok" : c === "p" ? "partial" : c === "f" ? "failed" : "idle"));

export default function RunHealthDemo() {
  return (
    <RunHealth
      workflows={[
        { name: "Lead routing", meta: "Typeform → HubSpot", runs: 1284, history: h("oooooooooooooooooooooooooooooo") },
        { name: "Invoice reminders", meta: "QuickBooks → Gmail", runs: 912, history: h("ooooo.ooooo.ooooo.oooop.ooooo.") },
        { name: "Job closeout sync", meta: "Jobber → QuickBooks", runs: 406, history: h("oooooooooooooooooopffpoooooooo") },
        { name: "Review requests", meta: "Jobber → Twilio", runs: 233, history: h("ooooooooooopoooooooooooooooopo") },
      ]}
    />
  );
}
