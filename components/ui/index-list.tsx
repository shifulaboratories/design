import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type IndexEntry = {
  title: string;
  description: string;
  href?: string;
  status?: { label: string; tone: "accent" | "success" | "warning" | "neutral" };
  meta?: string;
};

/** A numbered, ruled list for portfolios, changelogs and directories. */
export function IndexList({ entries, className }: { entries: IndexEntry[]; className?: string }) {
  return (
    <ol className={cn("border-t border-border", className)}>
      {entries.map((e, i) => {
        const Row = e.href ? "a" : "div";
        return (
          <li key={e.title} className="border-b border-border">
            <Row
              {...(e.href ? { href: e.href } : {})}
              className="group grid grid-cols-[40px_1fr_auto] items-center gap-4 py-5 transition-colors md:grid-cols-[56px_1.2fr_2fr_auto_24px] hover:bg-surface"
            >
              <span className="pl-1 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-lg font-medium tracking-tight md:text-xl">{e.title}</span>
              <span className="hidden text-sm text-muted md:block">{e.description}</span>
              <span className="flex items-center gap-3">
                {e.meta && <span className="label hidden text-muted md:inline">{e.meta}</span>}
                {e.status && (
                  <Badge tone={e.status.tone} dot>
                    {e.status.label}
                  </Badge>
                )}
              </span>
              {e.href ? (
                <ArrowUpRight className="hidden size-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent md:block" />
              ) : (
                <span className="hidden md:block" />
              )}
            </Row>
          </li>
        );
      })}
    </ol>
  );
}
