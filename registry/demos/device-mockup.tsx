import { DeviceMockup } from "@/components/ui/device-mockup";

const bars = [34, 48, 42, 60, 55, 74, 68, 90];

export default function DeviceMockupDemo() {
  return (
    <DeviceMockup label="A laptop showing a sales dashboard">
      <div className="flex size-full text-[1.7cqw]">
        <div className="flex w-1/5 flex-col gap-[1.4cqw] border-r border-border bg-surface p-[1.8cqw]">
          <span className="size-[3cqw] rounded-full bg-accent" />
          {[80, 60, 70, 50].map((w) => (
            <span key={w} className="h-[1cqw] rounded-full bg-foreground/15" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-[1.8cqw] p-[2.4cqw]">
          <p className="display text-[3.2cqw]">Good morning, Ana</p>
          <div className="grid grid-cols-3 gap-[1.4cqw]">
            {[["Booked", "$48.2k"], ["Collected", "$31.9k"], ["Late", "3"]].map(([k, v]) => (
              <div key={k} className="rounded-[1cqw] border border-border bg-surface p-[1.4cqw]">
                <p className="text-muted">{k}</p>
                <p className="text-[2.6cqw] font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex min-h-0 flex-1 items-end gap-[1cqw] rounded-[1cqw] border border-border bg-surface p-[1.6cqw]">
            {bars.map((h, i) => (
              <span key={i} className="flex-1 rounded-t-[0.5cqw] bg-accent" style={{ height: `${h}%`, opacity: 0.4 + i * 0.08 }} />
            ))}
          </div>
        </div>
      </div>
    </DeviceMockup>
  );
}
