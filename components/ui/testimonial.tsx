import * as React from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

export function Testimonial({
  quote,
  name,
  role,
  className,
}: {
  quote: string;
  name: string;
  role: string;
  className?: string;
}) {
  return (
    <figure className={cn("mx-auto flex max-w-3xl flex-col gap-8 px-5 py-20", className)}>
      <span className="display text-6xl leading-none text-accent" aria-hidden>
        &ldquo;
      </span>
      <blockquote className="display -mt-6 text-2xl md:text-4xl">{quote}</blockquote>
      <figcaption className="flex items-center gap-3">
        <Avatar name={name} size={40} />
        <div>
          <p className="text-sm font-medium">{name}</p>
          <p className="label text-muted">{role}</p>
        </div>
      </figcaption>
    </figure>
  );
}
