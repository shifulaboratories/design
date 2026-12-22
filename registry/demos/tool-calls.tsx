import { ChangedFiles, ReasoningTrace, ThinkingIndicator, ToolCalls } from "@/components/ui/tool-calls";

export default function ToolCallsDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <ReasoningTrace
        summary="Thought for 9 seconds"
        steps={[
          { title: "Read the pricing page", meta: "3 files" },
          { title: "Compared plans with last quarter", detail: "Team sign-ups are up 18%, mostly from the annual toggle." },
          { title: "Planned the change" },
        ]}
      />
      <ToolCalls
        summary="4 tool calls"
        calls={[
          { kind: "search", title: "Search", query: "pricing toggle annual", note: "6 results in app/ and components/" },
          {
            kind: "edit",
            title: "Edit",
            file: "components/pricing.tsx",
            added: 12,
            removed: 4,
            lines: ['- const yearly = false', '+ const [yearly, setYearly] = useState(true)', '+ <SegmentedControl options={periods} />'],
          },
          { kind: "run", title: "Run", command: "npm test", output: ["✓ 48 tests passed", "✓ built in 3.1s"] },
          { kind: "read", title: "Read", file: "screenshots/pricing.png", note: "1440 × 900 · toggle sits above the plans" },
        ]}
      />
      <ChangedFiles
        files={[
          { file: "pricing.tsx", added: 12, removed: 4 },
          { file: "plans.ts", added: 3 },
          { file: "page.tsx", added: 1, removed: 1 },
          { file: "globals.css", added: 2 },
          { file: "README.md", added: 6 },
        ]}
      />
      <ThinkingIndicator label="Writing the summary" />
    </div>
  );
}
