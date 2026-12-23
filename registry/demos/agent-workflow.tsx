import { Mail, PackageCheck, Scale, Search, Send } from "lucide-react";
import { AgentWorkflow } from "@/components/ui/agent-workflow";

export default function AgentWorkflowDemo() {
  return (
    <AgentWorkflow
      label="How the support agent handles a request"
      tasks={["Refund #4821", "Late order #4822", "Wrong size #4823"]}
      steps={[
        { title: "Read", detail: "Opens the email and works out what the customer wants.", icon: <Mail /> },
        { title: "Look up", detail: "Finds the order, the courier's updates and past messages.", icon: <Search /> },
        { title: "Decide", detail: "Checks your refund policy. Anything unusual goes to a person.", icon: <Scale /> },
        { title: "Reply", detail: "Writes back in your tone and issues the refund.", icon: <Send /> },
        { title: "Done", detail: "Logged in the CRM, with the reason.", icon: <PackageCheck /> },
      ]}
    />
  );
}
