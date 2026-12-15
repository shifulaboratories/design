import { Archive, Bold, Italic, Link2, Trash2 } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";

const btn =
  "grid size-9 place-items-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function TooltipDemo() {
  return (
    <div className="flex flex-col items-center gap-10 pt-12">
      <div role="toolbar" aria-label="Formatting" className="flex items-center gap-1 rounded-ui border border-border bg-surface p-1 shadow-ui">
        <Tooltip content="Bold (⌘B)" defaultOpen>
          <button type="button" aria-label="Bold" className={btn}>
            <Bold aria-hidden className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content="Italic (⌘I)">
          <button type="button" aria-label="Italic" className={btn}>
            <Italic aria-hidden className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content="Add link (⌘K)">
          <button type="button" aria-label="Add link" className={btn}>
            <Link2 aria-hidden className="size-4" />
          </button>
        </Tooltip>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Tooltip content="Archive, you can restore it for 30 days" side="bottom">
          <button type="button" aria-label="Archive" className={btn}>
            <Archive aria-hidden className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content="Delete" side="right">
          <button type="button" aria-label="Delete" className={btn}>
            <Trash2 aria-hidden className="size-4" />
          </button>
        </Tooltip>
      </div>
      <p className="text-sm text-muted">Hover or Tab to the buttons. Escape hides the tip.</p>
    </div>
  );
}
