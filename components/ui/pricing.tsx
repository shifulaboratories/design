import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export type Plan = {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  cta: { label: string; href: string };
  featured?: boolean;
};

export function Pricing({ plans, className }: { plans: Plan[]; className?: string }) {
  return (
    <section className={cn("mx-auto grid max-w-6xl gap-4 px-5 py-20 md:grid-cols-3", className)}>
      {plans.map((p) => (
        <div
          key={p.name}
          className={cn(
            "flex flex-col gap-6 rounded-ui border bg-surface p-6 shadow-ui",
            p.featured ? "border-accent" : "border-border",
          )}
        >
          <div className="flex items-center justify-between">
            <p className="label text-muted">{p.name}</p>
            {p.featured && <Badge tone="accent">Most picked</Badge>}
          </div>
          <p className="display text-5xl">
            {p.price}
            {p.period && <span className="ml-1 text-sm font-normal tracking-normal text-muted">{p.period}</span>}
          </p>
          <p className="text-sm text-muted">{p.description}</p>
          <ul className="flex flex-1 flex-col gap-2.5 border-t border-border pt-5">
            {p.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                {f}
              </li>
            ))}
          </ul>
          <a
            href={p.cta.href}
            className={buttonVariants({ variant: p.featured ? "accent" : "outline", className: "w-full" })}
          >
            {p.cta.label}
          </a>
        </div>
      ))}
    </section>
  );
}
