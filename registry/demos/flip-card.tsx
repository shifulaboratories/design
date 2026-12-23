import { FlipCard } from "@/components/ui/flip-card";

const people = [
  { name: "Ana Ruiz", role: "Design lead", initials: "AR", hue: 40, facts: [["Based in", "Lisbon"], ["Joined", "2021"], ["Ask about", "Type, grids"]] },
  { name: "Theo Park", role: "Motion engineer", initials: "TP", hue: 250, facts: [["Based in", "Seoul"], ["Joined", "2023"], ["Ask about", "Springs, shaders"]] },
];

export default function FlipCardDemo() {
  return (
    <div className="grid w-full max-w-xl gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
      {people.map((p, i) => (
        <FlipCard
          key={p.name}
          label={p.name}
          direction={i ? "vertical" : "horizontal"}
          faceClassName="h-80"
          front={
            <div className="flex h-full flex-col">
              <div
                aria-hidden
                className="flex flex-1 items-center justify-center"
                style={{ background: `radial-gradient(circle at 30% 20%, oklch(0.88 0.08 ${p.hue}), oklch(0.62 0.17 ${p.hue}))` }}
              >
                <span className="flex size-24 items-center justify-center rounded-full bg-black/60 text-3xl font-semibold text-white">{p.initials}</span>
              </div>
              <div className="p-5">
                <h3 className="display text-xl">{p.name}</h3>
                <p className="mt-1 text-sm text-muted">{p.role}</p>
              </div>
            </div>
          }
          back={
            <div className="flex h-full flex-col p-5">
              <p className="text-sm text-muted">About {p.name.split(" ")[0]}</p>
              <dl className="mt-4 flex flex-col divide-y divide-border">
                {p.facts.map(([k, v]) => (
                  <div key={k} className="py-3">
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="mt-0.5 font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          }
        />
      ))}
    </div>
  );
}
