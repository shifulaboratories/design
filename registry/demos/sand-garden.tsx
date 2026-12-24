import { SandGarden } from "@/components/ui/sand-garden";

export default function SandGardenDemo() {
  return (
    <SandGarden className="min-h-[36rem] rounded-none!">
      <div className="max-w-xs rounded-ui bg-surface p-5 text-foreground shadow-ui">
        <h2 className="display text-2xl">Take a slow minute</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Rake the sand. The bath house opens at six.</p>
      </div>
    </SandGarden>
  );
}
