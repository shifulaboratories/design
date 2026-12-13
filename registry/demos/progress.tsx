import { Progress } from "@/components/ui/progress";

export default function ProgressDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Progress value={68} />
      <Progress value={40} tone="warning" />
      <Progress value={75} tone="success" segments={8} />
      <Progress value={30} tone="primary" segments={12} />
    </div>
  );
}
