import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/site/eyebrow";

export function Hero({
  eyebrow,
  title,
  description,
  primary,
  secondary,
  aside,
  align = "left",
  className,
}: {
  eyebrow?: string;
  /** Each line renders on its own row, the way a manifesto reads. */
  title: string[];
  description: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Optional visual for the right column (left-aligned layout only). */
  aside?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  const centered = align === "center";
  return (
    <section className={cn("mx-auto max-w-6xl px-5 py-20 md:py-28", className)}>
      <div className={cn("grid items-center gap-12", !centered && aside && "md:grid-cols-[1.3fr_1fr]")}>
        <div className={cn("flex flex-col gap-7", centered && "items-center text-center")}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="display text-5xl md:text-7xl">
            {title.map((line, i) => (
              <span key={i} className={cn("block", i > 0 && centered && "text-muted")}>
                {line}
              </span>
            ))}
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted md:text-lg">{description}</p>
          {(primary || secondary) && (
            <div className="flex flex-wrap gap-3">
              {primary && (
                <a href={primary.href} className={buttonVariants({ size: "lg" })}>
                  {primary.label}
                  <ArrowRight className="size-4" />
                </a>
              )}
              {secondary && (
                <a href={secondary.href} className={buttonVariants({ size: "lg", variant: "outline" })}>
                  {secondary.label}
                </a>
              )}
            </div>
          )}
        </div>
        {!centered && aside && <div className="hidden md:block">{aside}</div>}
      </div>
    </section>
  );
}
