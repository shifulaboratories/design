import { changelog } from "@/content/changelog";

export const dynamic = "force-static";

const SITE = "https://design.shifulab.com";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const items = changelog
    .map((e) => {
      const link = `${SITE}${e.href ?? "/changelog"}`;
      return `    <item>
      <title>${esc(e.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">${esc(`${e.date}-${e.title}`)}</guid>
      <pubDate>${new Date(`${e.date}T12:00:00Z`).toUTCString()}</pubDate>
${e.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
      <description>${esc(e.body)}</description>
    </item>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Shifu Design Library changelog</title>
    <link>${SITE}/changelog</link>
    <description>New components, themes, guides and tools from Shifu Labs.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
