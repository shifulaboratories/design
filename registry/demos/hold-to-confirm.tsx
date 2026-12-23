import { Rocket, Trash2 } from "lucide-react";
import { HoldToConfirm } from "@/components/ui/hold-to-confirm";

export default function HoldToConfirmDemo() {
  return (
    <div className="w-full max-w-sm overflow-hidden rounded-ui border border-border bg-surface p-7 text-center shadow-ui">
      <p className="display text-2xl">Ready for launch?</p>
      <p className="mt-2 text-sm text-muted">12 pages go live for everyone. Hold the button until the ring closes.</p>
      <div className="mt-7 flex flex-col items-stretch gap-4">
        <HoldToConfirm done="You are live">
          <Rocket aria-hidden /> Hold to publish
        </HoldToConfirm>
        <HoldToConfirm tone="danger" duration={1800} done="Draft deleted">
          <Trash2 aria-hidden /> Hold to delete draft
        </HoldToConfirm>
      </div>
    </div>
  );
}
