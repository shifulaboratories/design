"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { PreviewScope } from "./preview-theme";

type Tab = "preview" | "code" | "usage";

export function ComponentPreview({
  children,
  sourceHtml,
  source,
  demoHtml,
  demo,
  layout = "center",
}: {
  children: React.ReactNode;
  sourceHtml: string;
  source: string;
  demoHtml: string;
  demo: string;
  layout?: "center" | "full";
}) {
  const [tab, setTab] = React.useState<Tab>("preview");
  const tabs: { id: Tab; label: string }[] = [
    { id: "preview", label: "Preview" },
    { id: "code", label: "Component" },
    { id: "usage", label: "Usage" },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-ui">
      <div className="flex items-center gap-1 border-b border-border p-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "h-8 rounded-control px-3.5 text-[13px] transition-colors",
              tab === t.id ? "bg-surface-2 font-medium text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
        {tab !== "preview" && (
          <CopyButton className="ml-auto" label="Copy" value={tab === "code" ? source : demo} />
        )}
      </div>
      {tab === "preview" ? (
        <PreviewScope
          className={cn(
            "m-2 mt-0 min-h-[360px] rounded-xl",
            layout === "center" ? "flex items-center justify-center p-8 md:p-14" : "overflow-x-auto",
          )}
        >
          {children}
        </PreviewScope>
      ) : (
        <div
          className="m-2 mt-0 max-h-[640px] overflow-auto rounded-xl bg-[#141416] p-5"
          dangerouslySetInnerHTML={{ __html: tab === "code" ? sourceHtml : demoHtml }}
        />
      )}
    </div>
  );
}
