import { ApprovalCard } from "@/components/ui/approval-card";

export default function ApprovalCardDemo() {
  return (
    <ApprovalCard
      questions={[
        { question: "Which plan should be featured?", options: ["Starter", "Team", "Business"] },
        { question: "Which billing periods do we offer?", options: ["Monthly", "Annual", "Lifetime"], multiple: true },
        { question: "When should the new page go live?", options: ["Right away", "Monday morning", "After review"] },
      ]}
    />
  );
}
