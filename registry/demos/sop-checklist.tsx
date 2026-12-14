import { SopChecklist } from "@/components/ui/sop-checklist";

export default function SopChecklistDemo() {
  return (
    <SopChecklist
      title="New client onboarding"
      owner="Ops"
      reviewed="Reviewed 3 Dec"
      sections={[
        {
          title: "Before kickoff",
          steps: [
            { id: "a", label: "Send welcome email and portal invite", role: "Account lead", required: true, done: true, detail: "Use the Welcome v3 template. The portal invite goes from the client record, not from your inbox." },
            { id: "b", label: "Collect logins for current tools", role: "Account lead", required: true, done: true },
            { id: "c", label: "Book the kickoff call", role: "Coordinator", detail: "Offer three slots in the next five working days. Invite every stakeholder on the signed proposal." },
          ],
        },
        {
          title: "Kickoff week",
          steps: [
            { id: "d", label: "Map the current workflow", role: "Consultant", required: true, detail: "Screen-record one real run of the process from start to finish. Note every copy-paste and every wait." },
            { id: "e", label: "Agree the first three automations", role: "Consultant", required: true },
            { id: "f", label: "Share the 30-day plan in the portal", role: "Account lead" },
          ],
        },
      ]}
    />
  );
}
