import { buildSearchIndex } from "@/lib/search-index";

export const dynamic = "force-static";

/** The ⌘K index. Fetched when someone reaches for search, so pages don't carry it. */
export function GET() {
  return Response.json(buildSearchIndex());
}
