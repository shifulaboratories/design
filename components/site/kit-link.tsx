"use client";

import { HoverLink as Link } from "@/components/site/hover-link";
import { useKit } from "./kit";

/** Header link to the kit page, with a count once something is saved. */
export function KitLink() {
  const { kit, ready } = useKit();
  const n = ready ? kit.favorites.length : 0;
  return (
    <Link href="/kit" className="label flex items-center gap-1.5 whitespace-nowrap text-muted transition-colors hover:text-foreground">
      Your kit
      {n > 0 && <span className="text-accent">{n}</span>}
    </Link>
  );
}
