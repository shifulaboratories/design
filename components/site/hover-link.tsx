"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * A Link that prefetches on hover or focus instead of when it scrolls into view.
 *
 * Next.js prefetches every visible link by default. Pages like /components
 * carry fifty live previews, so prefetching them from every header and card
 * cost more main-thread time than the page itself. Intent-based prefetch keeps
 * navigation instant without paying for routes nobody visits.
 */
export function HoverLink({ href, onPointerEnter, onFocus, ...props }: React.ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();
  const warm = React.useCallback(() => router.prefetch(href), [router, href]);
  return (
    <Link
      href={href}
      prefetch={false}
      onPointerEnter={(e) => {
        warm();
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      {...props}
    />
  );
}
