"use client";

import * as React from "react";
import { Bot, Check, Copy, ExternalLink, Terminal } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { claudeUrl, mcpCommand, v0Url } from "@/lib/links";

const buttonClass = "inline-flex h-11 items-center gap-2 px-5 text-sm font-medium transition-colors";
const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** One main button, Copy code, with every other way to take the item away in a More menu. */
export function UseActions({
  command,
  code,
  prompt,
  v0Name,
  className,
}: {
  command: string;
  code: string;
  prompt: string;
  /** Registry item name for Open in v0. Leave out where v0 can't open it. */
  v0Name?: string;
  className?: string;
}) {
  const [note, setNote] = React.useState<{ from: "code" | "menu"; text: string } | null>(null);
  const timer = React.useRef<number>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (from: "code" | "menu", value: string) => {
    let text = "Copied";
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      text = "Copy failed";
    }
    setNote({ from, text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(null), 1500);
  };
  const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

  return (
    <div className={cn("flex shrink-0 items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => copy("code", code)}
        className={cn(buttonClass, ring, "bg-foreground text-background hover:bg-foreground/85")}
      >
        {note?.from === "code" && note.text === "Copied" ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
        {note?.from === "code" ? note.text : "Copy code"}
      </button>
      <DropdownMenu
        label={note?.from === "menu" ? note.text : "More"}
        align="end"
        className="max-sm:static"
        triggerClassName={cn(buttonClass, "rounded-none bg-transparent shadow-none")}
        menuClassName="rounded-none"
        items={[
          { label: "Copy install command", icon: <Terminal />, onSelect: () => copy("menu", command) },
          { label: "Copy prompt for an agent", icon: <Copy />, onSelect: () => copy("menu", prompt) },
          { label: "Copy agent setup", icon: <Bot />, onSelect: () => copy("menu", mcpCommand) },
          { type: "separator" },
          { label: "Open in Claude", icon: <ExternalLink />, onSelect: () => open(claudeUrl(prompt)) },
          ...(v0Name ? [{ label: "Open in v0", icon: <ExternalLink />, onSelect: () => open(v0Url(v0Name)) }] : []),
        ]}
      />
      <span className="sr-only" aria-live="polite">
        {note?.text}
      </span>
    </div>
  );
}
