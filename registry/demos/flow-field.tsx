import { FlowField } from "@/components/ui/flow-field";

export default function FlowFieldDemo() {
  return (
    <FlowField className="min-h-[34rem]">
      <div className="flex max-w-xl flex-col items-center gap-4 text-center">
        <h3 className="display text-(length:--type-hero)">Find the current</h3>
        <p className="text-lg">Nine thousand particles, all going somewhere.</p>
      </div>
    </FlowField>
  );
}
