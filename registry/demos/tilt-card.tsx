import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { TiltCard, TiltLayer } from "@/components/ui/tilt-card";

export default function TiltCardDemo() {
  return (
    <TiltCard className="max-w-sm p-3">
      <div className="relative flex h-52 items-center justify-center rounded-[calc(var(--radius)*0.7)] bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--accent)_55%,white),var(--accent)_60%)] transform-3d">
        {[0, 1, 2].map((i) => (
          <TiltLayer
            key={i}
            aria-hidden
            depth={14 + i * 22}
            className="absolute rounded-full border border-white/40 bg-white/15 shadow-[0_12px_30px_-10px_rgb(0_0_0/0.35)]"
            style={{ width: 168 - i * 50, height: 168 - i * 50 }}
          />
        ))}
        <TiltLayer depth={56} className="absolute top-3 left-3 flex rounded-pill bg-surface">
          <Badge tone="success" dot>
            12 seats left
          </Badge>
        </TiltLayer>
      </div>
      <div className="p-3 pt-5 transform-3d">
        <TiltLayer depth={30} className="flex items-baseline justify-between gap-4">
          <h3 className="display text-2xl">Orbit workshop</h3>
          <p className="text-lg font-medium tabular-nums">$240</p>
        </TiltLayer>
        <TiltLayer depth={18}>
          <p className="mt-2 text-sm text-muted">Two days on motion for product teams. You leave with a working prototype.</p>
        </TiltLayer>
        <TiltLayer depth={40} className="mt-5">
          <a href="#orbit" className={buttonVariants({ className: "w-full" })}>
            Save a seat <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </TiltLayer>
      </div>
    </TiltCard>
  );
}
