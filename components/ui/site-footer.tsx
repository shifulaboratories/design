import * as React from "react";
import { cn } from "@/lib/utils";

export function SiteFooter({
  brand,
  tagline,
  groups,
  legal,
  className,
}: {
  brand: React.ReactNode;
  tagline?: string;
  groups: { title: string; links: { label: string; href: string }[] }[];
  legal?: string;
  className?: string;
}) {
  return (
    <footer className={cn("border-t border-border", className)}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">{brand}</p>
          {tagline && <p className="max-w-xs text-sm text-muted">{tagline}</p>}
        </div>
        {groups.map((g) => (
          <div key={g.title} className="flex flex-col gap-3">
            <p className="label text-muted">{g.title}</p>
            <ul className="flex flex-col gap-2">
              {g.links.map((l) => (
                <li key={l.href + l.label}>
                  <a href={l.href} className="rounded-control text-sm transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {legal && (
        <div className="border-t border-border">
          <p className="label mx-auto max-w-6xl px-5 py-5 text-muted">{legal}</p>
        </div>
      )}
    </footer>
  );
}
