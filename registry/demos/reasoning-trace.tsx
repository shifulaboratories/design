import { ReasoningTrace } from "@/components/ui/reasoning-trace";

export default function ReasoningTraceDemo() {
  return (
    <ReasoningTrace
      summary="Thought for 9 seconds"
      steps={[
        { title: "Read the pricing page", meta: "3 files" },
        { title: "Compared plans with last quarter", detail: "Team plan sign-ups are up 18%, mostly from the annual toggle." },
        { title: "Searched support tickets", meta: "42 matches" },
        { title: "Writing the summary", status: "active" },
        { title: "Suggest copy changes", status: "pending" },
      ]}
    />
  );
}
