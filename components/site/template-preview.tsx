"use client";

import * as React from "react";
import { getTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { ThemeScope } from "./preview-theme";

type Tab = "preview" | "code";

/** Live preview of an example in a browser-style frame, in the theme it was built in, with its source. */
export function TemplatePreview({
  children,
  theme: defaultTheme,
  url,
  kind,
  source,
  sourceHtml,
}: {
  children: React.ReactNode;
  theme: string;
  url: string;
  kind: "app" | "site";
  source: string;
  sourceHtml: string;
}) {
  const [tab, setTab] = React.useState<Tab>("preview");
  const theme = getTheme(defaultTheme);

  return (
    <div className="border border-border">
      <div className="flex flex-wrap items-center border-b border-border">
        {(["preview", "code"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "label h-11 border-r border-border px-5 transition-colors",
              tab === t ? "bg-surface text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {t === "preview" ? "Preview" : "Code"}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 px-2 py-1.5">
          {tab === "code" && <CopyButton label="Copy" value={source} />}
        </div>
      </div>
      {tab === "preview" ? (
        <div className="bg-surface p-2 md:p-4">
          <div className="overflow-hidden border border-border">
            <div className="flex h-8 items-center gap-1.5 border-b border-border bg-background px-3">
              <span className="size-2 rounded-full bg-border" />
              <span className="size-2 rounded-full bg-border" />
              <span className="size-2 rounded-full bg-border" />
              <span className="mx-auto truncate font-mono text-[11px] text-muted">{url}</span>
            </div>
            <ThemeScope theme={theme} className={cn(kind === "app" && "overflow-x-auto")}>
              {children}
            </ThemeScope>
          </div>
        </div>
      ) : (
        <div className="max-h-[760px] overflow-auto bg-[#101010] p-5" dangerouslySetInnerHTML={{ __html: sourceHtml }} />
      )}
    </div>
  );
}

/** A small, non-interactive live render of an example for cards, scaled to fit its box. */
export function TemplateThumb({ theme, children, className }: { theme: string; children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(0.3);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("relative aspect-[16/10] overflow-hidden", className)} aria-hidden inert>
      <ThemeScope
        theme={getTheme(theme)}
        className="pointer-events-none absolute top-0 left-0 w-[1280px] origin-top-left"
        style={{ transform: `scale(${scale})` }}
      >
        {children}
      </ThemeScope>
    </div>
  );
}
