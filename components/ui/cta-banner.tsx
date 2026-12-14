import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function CtaBanner({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action: { label: string; href: string };
  className?: string;
}) {
  return (
    <section className={cn("mx-auto max-w-6xl px-5 py-16", className)}>
      <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-ui bg-accent p-8 text-accent-foreground md:flex-row md:items-end md:justify-between md:p-12">
        <div className="relative z-10 flex max-w-2xl flex-col gap-3">
          <h2 className="display text-3xl md:text-5xl">{title}</h2>
          {description && <p className="text-base opacity-95">{description}</p>}
        </div>
        <a
          href={action.href}
          className={cn(
            buttonVariants({ size: "lg" }),
            "relative z-10 bg-accent-foreground text-accent hover:opacity-90",
          )}
        >
          {action.label}
          <ArrowRight className="size-4" />
        </a>
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          className="pointer-events-none absolute -top-10 -right-10 size-64 opacity-15"
        >
          <path d="M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}
