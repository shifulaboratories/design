import { jsonLdFor } from "@/lib/seo";

/** JSON-LD for a page (schema.org graph from lib/seo.ts). Server-only, no client JS. */
export function PageSchema({ path }: { path: string }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFor(path)).replace(/</g, "\\u003c") }}
    />
  );
}
