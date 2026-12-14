"use client";

import { usePathname } from "next/navigation";

/** Hides the site header and footer on bare routes such as the preview iframes. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path?.startsWith("/embed/")) return null;
  return <>{children}</>;
}
