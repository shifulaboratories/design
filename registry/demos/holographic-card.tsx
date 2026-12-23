import { HolographicCard } from "@/components/ui/holographic-card";

export default function HolographicCardDemo() {
  return (
    <HolographicCard className="flex aspect-[5/7] max-w-72 flex-col justify-between p-6">
      <div className="flex items-start justify-between text-sm font-medium">
        <span>Night Shift</span>
        <span className="tabular-nums">0042</span>
      </div>
      <svg aria-hidden viewBox="0 0 120 120" className="mx-auto w-40 fill-none stroke-white" strokeWidth="1.2">
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx="60" cy="60" rx="54" ry="18" transform={`rotate(${i * 15} 60 60)`} opacity={0.35 + (i % 3) * 0.25} />
        ))}
        <circle cx="60" cy="60" r="9" className="fill-white" />
      </svg>
      <div>
        <h3 className="display text-3xl">Founding member</h3>
        <p className="mt-2 text-sm">One of the first hundred. Doors open at nine.</p>
      </div>
    </HolographicCard>
  );
}
