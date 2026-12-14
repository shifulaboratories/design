import { Switch } from "@/components/ui/switch";

export default function SwitchDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col divide-y divide-border rounded-ui border border-border bg-surface">
      {[
        ["Weekly digest", true],
        ["Mentions only", false],
        ["Show drafts", true],
      ].map(([label, on]) => (
        <div key={label as string} className="flex items-center justify-between px-4 py-3">
          <span className="text-sm">{label}</span>
          <Switch defaultChecked={on as boolean} label={label as string} />
        </div>
      ))}
    </div>
  );
}
