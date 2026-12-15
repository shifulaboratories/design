import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { KitView } from "@/components/site/kit-view";
import { registry } from "@/registry";
import { themes } from "@/lib/themes";

export const metadata: Metadata = {
  title: "Your kit",
  description: "Your favourite components, themes and notes, and the MCP connection that lets an agent build with them.",
  // Personal, stored in the visitor's browser: nothing for search engines here.
  robots: { index: false, follow: true },
};

export default function KitPage() {
  return (
    <>
      <PageHeader
        eyebrow="Your kit"
        title="The parts you like, ready for your agent."
        description="Heart components and themes as you browse and leave notes on how you use them. It all stays in this browser. Create an agent key to sync it, and any MCP agent you connect will build with your favourites first."
      />
      <KitView
        components={registry.map(({ name, title, description, category }) => ({ name, title, description, category }))}
        themes={themes.map(({ slug, name, tagline }) => ({ slug, name, tagline }))}
      />
    </>
  );
}
