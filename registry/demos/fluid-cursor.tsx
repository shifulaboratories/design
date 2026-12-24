import { FluidCursor } from "@/components/ui/fluid-cursor";

export default function FluidCursorDemo() {
  return (
    <FluidCursor className="min-h-[34rem]">
      <div className="flex max-w-xl flex-col items-center gap-4 text-center">
        <h3 className="display text-(length:--type-hero)">Stir something up</h3>
        <p className="text-lg">Drag your cursor through the ink. Click to drop more.</p>
      </div>
    </FluidCursor>
  );
}
