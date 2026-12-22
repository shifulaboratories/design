import * as React from "react";
import { cn } from "@/lib/utils";

/** A small section label, e.g. "01 · THE METHOD". */
export function Eyebrow({
  index,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement> & { index?: string }) {
  return (
    <p className={cn("label flex items-center gap-3 text-muted", className)} {...props}>
      {index && <span className="text-accent">{index}</span>}
      {index && <span className="h-px w-6 bg-border" aria-hidden />}
      <span>{children}</span>
    </p>
  );
}
