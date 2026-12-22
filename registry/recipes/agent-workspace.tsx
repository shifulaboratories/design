import { ApprovalQueue } from "@/components/ui/approval-queue";
import { PromptComposer } from "@/components/ui/prompt-composer";
import { ReasoningTrace, ThinkingIndicator, ToolCalls } from "@/components/ui/tool-calls";

/**
 * Agent workspace: one chat turn where an agent thinks, shows its tool calls,
 * asks before acting, and waits for the next prompt.
 * Built from tool-calls, approval-queue and prompt-composer.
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

      <ApprovalQueue
        className="max-w-none"
        items={[
          { id: "1", type: "Email", title: "Send 9 follow-ups at 9 AM", requester: "Pipeline agent", amount: "9 drafts", age: "now" },
          { id: "2", type: "Deals", title: "Close 32 deals with no reply as lost", requester: "Pipeline agent", amount: "32 deals", age: "now" },
        ]}
      />

      <div className="mt-auto flex flex-col gap-3">
        <ThinkingIndicator label="Waiting for you" running={false} showTime={false} />
        <PromptComposer sources={["Pipeline", "Gmail"]} />
      </div>
    </div>
  );
}
