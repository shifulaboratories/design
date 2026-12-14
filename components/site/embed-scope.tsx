"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { getTheme } from "@/lib/themes";
import { themeInMode } from "@/lib/theme-mode";
import { ThemeScope } from "./preview-theme";

/** Reads ?theme= and ?mode= from the iframe URL and themes the demo with them. */
export function EmbedScope({ layout, children }: { layout: "center" | "full"; children: React.ReactNode }) {
  const [params, setParams] = React.useState<{ theme?: string; mode?: string }>({});
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setParams({ theme: q.get("theme") ?? undefined, mode: q.get("mode") ?? undefined });
  }, []);
  const base = getTheme(params.theme);
  const theme = params.mode === "light" || params.mode === "dark" ? themeInMode(base, params.mode) : base;
  return (
    <ThemeScope
      theme={theme}
      className={cn("min-h-dvh", layout === "center" && "flex items-center justify-center p-5")}
    >
      {children}
    </ThemeScope>
  );
}
