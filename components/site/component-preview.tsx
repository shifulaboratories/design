"use client";

import * as React from "react";
import { Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemePicker, ThemeScope, usePreviewTheme } from "./preview-theme";

const ring = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/**
 * The frame on a component page: a live preview and its code, with a theme
 * picker and a phone-width view (a real 390px iframe, so breakpoints fire).
 */
export function ComponentPreview({
  name,
  children,
  sourceHtml,
  layout = "center",
}: {
  name: string;
  children: React.ReactNode;
  sourceHtml: string;
  layout?: "center" | "full";
}) {
  const [tab, setTab] = React.useState<"preview" | "code">("preview");
  const [phone, setPhone] = React.useState(false);
  const { theme } = usePreviewTheme();
  const id = React.useId();

  return (
    <div className="border border-border">
      <div className="flex items-center border-b border-border">
        <div role="tablist" aria-label="View" className="flex">
          {(["preview", "code"] as const).map((t) => (
            <button
              key={t}
              id={`${id}-${t}`}
              type="button"
              role="tab"
              aria-selected={tab === t}
              aria-controls={`${id}-panel`}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                const other = t === "preview" ? "code" : "preview";
                setTab(other);
                document.getElementById(`${id}-${other}`)?.focus();
              }}
              className={cn(
                "h-12 px-4 text-sm capitalize transition-colors sm:px-5",
                ring,
                tab === t ? "font-medium text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "preview" && (
          <div className="ml-auto flex items-center gap-2 px-3">
            <ThemePicker />
            <button
              type="button"
              title="Phone width"
              aria-label="Phone width"
              aria-pressed={phone}
              onClick={() => setPhone((p) => !p)}
              className={cn(
                "hidden size-8 items-center justify-center border transition-colors sm:inline-flex",
                ring,
                phone ? "border-foreground text-foreground" : "border-border text-muted hover:border-muted hover:text-foreground",
              )}
            >
              <Smartphone aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </div>

      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`}>
        {tab === "code" ? (
          <div tabIndex={0} className={cn("max-h-[640px] overflow-auto bg-[#101010] p-5", ring)} dangerouslySetInnerHTML={{ __html: sourceHtml }} />
        ) : phone ? (
          <div className="flex justify-center bg-surface px-4 py-8">
            <iframe
              key={theme.slug}
              title={`${name} at phone width`}
              src={`/embed/${name}?theme=${theme.slug}`}
              loading="lazy"
              className="h-[720px] w-[390px] max-w-full border border-border bg-background"
            />
          </div>
        ) : (
          <ThemeScope
            theme={theme}
            style={{ minHeight: 360 }}
            className={cn(layout === "center" ? "flex items-center justify-center p-8 md:p-14" : "overflow-x-auto")}
          >
            {children}
          </ThemeScope>
        )}
      </div>
    </div>
  );
}
