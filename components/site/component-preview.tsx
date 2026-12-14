"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { getTheme, themes } from "@/lib/themes";
import { themeInMode } from "@/lib/theme-mode";
import { CopyButton } from "./copy-button";
import { ThemeScope, usePreviewTheme } from "./preview-theme";

const Playground = dynamic(() => import("./playground").then((m) => m.Playground), {
  loading: () => <p className="p-8 text-sm text-muted">Loading playground…</p>,
});

type Tab = "preview" | "playground" | "code" | "usage";
type Width = "desktop" | "mobile";

/**
 * The preview frame on a component page: live preview, playground and code
 * tabs, plus a toolbar to try the component in any theme, in light or dark,
 * and at phone width (a real 390px iframe, so breakpoints fire).
 */
export function ComponentPreview({
  name,
  children,
  sourceHtml,
  source,
  demoHtml,
  demo,
  layout = "center",
  hasPlayground = false,
  embedPath = `/embed/${name}`,
  initialTheme,
  codeLabel = "Component",
  minHeight = 360,
}: {
  name: string;
  children: React.ReactNode;
  sourceHtml: string;
  source: string;
  /** Usage example. Leave out to hide the Usage tab. */
  demoHtml?: string;
  demo?: string;
  layout?: "center" | "full";
  hasPlayground?: boolean;
  /** Bare page the phone-width iframe loads. */
  embedPath?: string;
  /** Theme to open in instead of the site-wide preview theme. */
  initialTheme?: string;
  codeLabel?: string;
  minHeight?: number;
}) {
  const [tab, setTab] = React.useState<Tab>("preview");
  const site = usePreviewTheme().theme;
  const [themeSlug, setThemeSlug] = React.useState<string | null>(initialTheme ?? null);
  const [mode, setMode] = React.useState<"light" | "dark" | null>(null);
  const [width, setWidth] = React.useState<Width>("desktop");

  const base = themeSlug ? getTheme(themeSlug) : site;
  const effectiveMode = mode ?? base.mode;
  const theme = themeInMode(base, effectiveMode);
  const live = tab === "preview" || tab === "playground";

  const tabs: { id: Tab; label: string }[] = [
    { id: "preview", label: "Preview" },
    ...(hasPlayground ? [{ id: "playground" as const, label: "Playground" }] : []),
    { id: "code", label: codeLabel },
    ...(demo !== undefined ? [{ id: "usage" as const, label: "Usage" }] : []),
  ];

  return (
    <div className="border border-border">
      <div className="flex flex-wrap items-center border-b border-border">
        <div role="tablist" aria-label="View" className="flex overflow-x-auto [scrollbar-width:none]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "label h-11 shrink-0 border-r border-border px-4 transition-colors focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-5",
                tab === t.id ? "bg-surface text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5 px-2 py-1.5">
          {live ? (
            <>
              <label className="sr-only" htmlFor={`theme-${name}`}>
                Preview theme
              </label>
              <select
                id={`theme-${name}`}
                value={themeSlug ?? ""}
                onChange={(e) => {
                  setThemeSlug(e.target.value || null);
                  setMode(null);
                }}
                className="label h-8 max-w-[11rem] border border-border bg-background px-2 text-foreground hover:border-muted focus-visible:outline focus-visible:outline-accent"
              >
                <option value="">Site theme · {site.name}</option>
                {themes.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
              <ToolButton
                label={effectiveMode === "dark" ? "Switch to light" : "Switch to dark"}
                onClick={() => setMode(effectiveMode === "dark" ? "light" : "dark")}
              >
                {effectiveMode === "dark" ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
              </ToolButton>
              {tab === "preview" && (
                <div role="radiogroup" aria-label="Preview width" className="flex">
                  <ToolButton label="Desktop width" pressed={width === "desktop"} onClick={() => setWidth("desktop")}>
                    <Monitor className="size-3.5" />
                  </ToolButton>
                  <ToolButton label="Phone width" pressed={width === "mobile"} onClick={() => setWidth("mobile")}>
                    <Smartphone className="size-3.5" />
                  </ToolButton>
                </div>
              )}
            </>
          ) : (
            <CopyButton label="Copy" value={tab === "code" ? source : (demo ?? "")} />
          )}
        </div>
      </div>
      {theme.approximate && live && (
        <p className="border-b border-border bg-surface px-4 py-2 text-xs text-muted">
          {base.name} has no {effectiveMode} version yet. This is an approximation: its accent, radius and type on neutral{" "}
          {effectiveMode} greys.
        </p>
      )}

      {tab === "preview" &&
        (width === "mobile" ? (
          <div className="flex justify-center bg-surface px-4 py-8">
            <iframe
              key={`${base.slug}-${effectiveMode}`}
              title={`${name} at phone width`}
              src={`${embedPath}?theme=${base.slug}&mode=${effectiveMode}`}
              loading="lazy"
              className="h-[720px] w-[390px] max-w-full border border-border bg-background shadow-[0_20px_60px_-30px_rgb(0_0_0/0.6)]"
            />
          </div>
        ) : (
          <ThemeScope
            theme={theme}
            style={{ minHeight }}
            className={cn(
              layout === "center" ? "flex items-center justify-center p-8 md:p-14" : "overflow-x-auto",
            )}
          >
            {children}
          </ThemeScope>
        ))}
      {tab === "playground" && <Playground name={name} theme={theme} />}
      {(tab === "code" || tab === "usage") && (
        <div
          className="max-h-[640px] overflow-auto bg-[#101010] p-5"
          dangerouslySetInnerHTML={{ __html: tab === "code" ? sourceHtml : (demoHtml ?? "") }}
        />
      )}
    </div>
  );
}

function ToolButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      {...(pressed !== undefined ? { role: "radio", "aria-checked": pressed } : {})}
      onClick={onClick}
      className={cn(
        "inline-flex size-8 items-center justify-center border transition-colors focus-visible:outline focus-visible:outline-accent",
        pressed ? "border-foreground text-foreground" : "border-border text-muted hover:border-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
