"use client";

import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { cn } from "@/lib/utils";
import { defaultTheme, featuredThemes } from "@/lib/themes";
import { FavoriteButton, useKit } from "./kit";
import { usePreviewTheme } from "./preview-theme";

/** The featured theme thumbnails are shown in: the visitor's pick, or the default if theirs has no thumbnails. */
export function useThumbTheme() {
  const { theme } = usePreviewTheme();
  return featuredThemes.includes(theme) ? theme : defaultTheme;
}

/**
 * One component in a grid: a static thumbnail and its name. Thumbnails are
 * images made by `npm run thumbs`, so a full gallery runs no component code.
 */
export function ComponentCard({ name, title, eager = false }: { name: string; title: string; eager?: boolean }) {
  const theme = useThumbTheme();
  const { ready, isFavorite } = useKit();
  const saved = ready && isFavorite(name);
  return (
    <div className="group relative">
      <div className="aspect-[4/3] overflow-hidden border border-border bg-surface transition-colors group-hover:border-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
        <img
          src={`/thumbs/${theme.slug}/${name}.webp`}
          alt=""
          width={800}
          height={600}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="size-full object-cover"
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Link
          href={`/components/${name}`}
          className="min-w-0 text-sm font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent"
        >
          {title}
        </Link>
        <FavoriteButton
          name={name}
          label={title}
          className={cn(
            "-mr-2 border-transparent bg-transparent hover:border-transparent focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            !saved && "opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100",
          )}
        />
      </div>
    </div>
  );
}
