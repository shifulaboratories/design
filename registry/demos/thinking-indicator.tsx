import { ThinkingIndicator } from "@/components/ui/thinking-indicator";

export default function ThinkingIndicatorDemo() {
  return (
    <div className="flex flex-col items-start gap-5">
      <ThinkingIndicator label="Reading your repo" />
      <ThinkingIndicator label="Drafting the launch note" variant="dots" />
      <ThinkingIndicator label="Paused" running={false} showTime={false} />
    </div>
  );
}
