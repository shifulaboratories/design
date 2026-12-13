import * as React from "react";
import { cn } from "@/lib/utils";

const palette = ["#e8d5c4", "#c9d7e8", "#d4e8c9", "#e8c9d9", "#e8e2c4", "#d0c9e8"];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function Avatar({
  name,
  src,
  size = 32,
  className,
}: {
  name: string;
  src?: string;
  size?: number;
  className?: string;
}) {
  const color = palette[name.length % palette.length];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill font-mono text-[10px] font-semibold text-[#1a1a1a]",
        className,
      )}
      style={{ width: size, height: size, background: color }}
      title={name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((n) => (
        <Avatar key={n} name={n} className="ring-2 ring-background" />
      ))}
      {rest > 0 && (
        <span className="inline-flex size-8 items-center justify-center rounded-pill bg-surface-2 font-mono text-[10px] text-muted ring-2 ring-background">
          +{rest}
        </span>
      )}
    </div>
  );
}
