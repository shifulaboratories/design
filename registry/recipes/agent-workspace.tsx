import { ApprovalCard } from "@/components/ui/approval-card";
import { PromptComposer } from "@/components/ui/prompt-composer";
import { ReasoningTrace } from "@/components/ui/reasoning-trace";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";
import { ToolCalls } from "@/components/ui/tool-calls";

/**
 * Agent workspace: one chat turn where an agent thinks, shows its tool calls,
 * asks before acting, and waits for the next prompt.
 * Built from thinking-indicator, reasoning-trace, tool-calls, approval-card and prompt-composer.
 */

export default function AgentWorkspace() {
  return (
    <div className="mx-auto flex min-h-[720px] w-full max-w-2xl flex-col gap-5 px-5 py-10">
      <div className="ml-auto max-w-md rounded-ui bg-surface-2 px-4 py-3 text-sm">
        Clean up the stale deals in the pipeline and draft follow-ups for anything worth saving.
      </div>

      <ReasoningTrace
        summary="Worked for 14 seconds"
        steps={[
          { title: "Pulled open deals from the CRM", meta: "212 deals" },
          { title: "Found deals with no activity in 30 days", detail: "41 deals, $612K in total. 9 have a reply waiting on our side." },
          { title: "Drafted follow-ups for the 9 worth saving", meta: "9 drafts" },
          { title: "Waiting for your approval", status: "active" },
        ]}
      />

      <ToolCalls
        summary="3 tool calls"
        calls={[
          { kind: "search", title: "Search", query: "deals last_activity < 30d", note: "41 matches" },
          { kind: "read", title: "Read", file: "Email threads for 41 deals", note: "9 have an unanswered reply" },
          { kind: "edit", title: "Draft", file: "9 follow-up emails", added: 9 },
        ]}
      />

      <ApprovalCard
        questions={[
          { question: "What should happen to the 32 deals with no reply?", options: ["Close as lost", "Move to nurture", "Leave them"] },
          { question: "Send the 9 follow-ups now?", options: ["Send now", "Schedule for 9 AM", "Let me review"] },
        ]}
      />

      <div className="mt-auto flex flex-col gap-3">
        <ThinkingIndicator label="Waiting for you" running={false} showTime={false} />
        <PromptComposer sources={["Pipeline", "Gmail"]} />
      </div>
    </div>
  );
}
