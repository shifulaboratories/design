import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { claudeUrl, mcpCommand, v0Url } from "@/lib/links";
import { Command, CopyButton } from "./copy-button";

const linkClass =
  "label inline-flex h-8 items-center gap-1.5 border border-border px-3 text-muted transition-colors hover:border-foreground hover:text-foreground focus-visible:outline focus-visible:outline-accent";

/**
 * Every way to take a component or recipe away: the CLI command, the code,
 * a ready-made agent prompt, Open in v0 / Claude, and the MCP setup line.
 */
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
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <p className="label text-muted">Install</p>
      <Command value={command} />
      <div className="flex flex-wrap gap-1.5">
        <CopyButton label="Copy code" value={code} />
        <CopyButton label="Copy agent prompt" value={prompt} />
        {v0Name && (
          <a href={v0Url(v0Name)} target="_blank" rel="noreferrer" className={linkClass}>
            Open in v0 <ArrowUpRight className="size-3" />
          </a>
        )}
        <a href={claudeUrl(prompt)} target="_blank" rel="noreferrer" className={linkClass}>
          Open in Claude <ArrowUpRight className="size-3" />
        </a>
        <CopyButton label="Agent setup" value={mcpCommand} />
      </div>
      <p className="text-xs text-muted">
        Agent setup copies <code className="font-mono">claude mcp add</code> for the library&apos;s MCP server. Cursor and VS Code
        config is on the{" "}
        <a href="/kit" className="underline decoration-border underline-offset-4 hover:text-foreground">
          kit page
        </a>
        .
      </p>
    </div>
  );
}
