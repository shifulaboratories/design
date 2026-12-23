import { CubeSwitcher } from "@/components/ui/cube-switcher";

const views = [
  { label: "Revenue", value: "$1.24M", note: "Up 18% on last quarter", bars: [40, 48, 45, 60, 72, 88] },
  { label: "Customers", value: "862", note: "74 joined in June", bars: [30, 42, 55, 58, 70, 78] },
  { label: "Response", value: "2h 10m", note: "Half of what it was in March", bars: [92, 85, 70, 62, 50, 44] },
  { label: "Renewals", value: "96%", note: "Two accounts left this quarter", bars: [80, 84, 82, 88, 90, 94] },
];

export default function CubeSwitcherDemo() {
  return (
    <CubeSwitcher
      label="Quarterly results"
      defaultIndex={0}
      views={views.map((v) => ({
        label: v.label,
        content: (
          <div className="flex h-full flex-col p-7">
            <p className="text-sm text-muted">{v.label}</p>
            <p className="display mt-2 text-5xl tabular-nums">{v.value}</p>
            <p className="mt-2 text-sm text-muted">{v.note}</p>
            <div aria-hidden className="mt-auto flex h-20 items-end gap-2">
              {v.bars.map((h, i) => (
                <span key={i} className="flex-1 rounded-t-sm bg-accent" style={{ height: `${h}%`, opacity: 0.4 + i * 0.12 }} />
              ))}
            </div>
          </div>
        ),
      }))}
    />
  );
}
