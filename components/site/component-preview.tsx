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
    <div className="border border-border">
      <div className="flex items-center border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "label h-11 border-r border-border px-5 transition-colors",
              tab === t.id ? "bg-surface text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
        {tab !== "preview" && (
          <CopyButton className="mr-2 ml-auto" label="Copy" value={tab === "code" ? source : demo} />
        )}
      </div>
      {tab === "preview" ? (
        <PreviewScope
          className={cn(
            "min-h-[360px]",
            layout === "center" ? "flex items-center justify-center p-8 md:p-14" : "overflow-x-auto",
          )}
        >
          {children}
        </PreviewScope>
      ) : (
        <div
          className="max-h-[640px] overflow-auto bg-[#101010] p-5"
          dangerouslySetInnerHTML={{ __html: tab === "code" ? sourceHtml : demoHtml }}
        />
      )}
    </div>
  );
}
