import { Moon, Sun } from "lucide-react";
import { JellyToggle } from "@/components/ui/jelly-toggle";

const settings = [
  { label: "Sound effects", hint: "Clicks, pops and chimes", on: true },
  { label: "Weekly summary", hint: "Every Monday at 9 AM", on: false },
];

export default function JellyToggleDemo() {
  return (
    <div className="w-full max-w-sm">
      <div className="flex justify-center py-8">
        <JellyToggle label="Dark mode" size="lg" defaultChecked on={<Moon />} off={<Sun />} />
      </div>
      <div className="divide-y divide-border rounded-ui border border-border bg-surface px-5 shadow-ui">
        {settings.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-6 py-4">
            <div>
              <p className="text-sm font-medium">{s.label}</p>
              <p className="mt-0.5 text-sm text-muted">{s.hint}</p>
            </div>
            <JellyToggle label={s.label} defaultChecked={s.on} />
          </div>
        ))}
      </div>
    </div>
  );
}
