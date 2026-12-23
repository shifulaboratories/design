import { AgentCouncil, type CouncilAgent, type CouncilTurn } from "@/components/ui/agent-council";

const agents: CouncilAgent[] = [
  { id: "growth", name: "Growth" },
  { id: "finance", name: "Finance" },
  { id: "support", name: "Support" },
  { id: "legal", name: "Legal" },
];

const turns: CouncilTurn[] = [
  { agent: "finance", side: 0, text: "Costs are up 11%. We should raise prices in March." },
  { agent: "growth", side: 0, text: "Agreed. Our last rise lost us fewer than 1% of customers." },
  { agent: "support", side: 1, text: "We told 340 customers there'd be no changes before summer." },
  { agent: "legal", side: 1, text: "That promise is in writing for 12 of them. Wait." },
  { agent: "growth", side: 1, text: "Fair. A broken promise costs more than three months of margin." },
];

export default function AgentCouncilDemo() {
  return (
    <AgentCouncil
      question="Should we raise prices in March?"
      options={["Raise in March", "Wait"]}
      agents={agents}
      turns={turns}
      verdict="Wait until June, and tell customers in April."
    />
  );
}
