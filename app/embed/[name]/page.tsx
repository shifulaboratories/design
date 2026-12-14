import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmbedScope } from "@/components/site/embed-scope";
import { getEntry, registry } from "@/registry";
import { demos } from "@/registry/demos";

/** A component's demo alone, for the phone-width iframe on its page. */

export const dynamicParams = false;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export function generateStaticParams() {
  return registry.map((e) => ({ name: e.name }));
}

export default async function EmbedPage(props: PageProps<"/embed/[name]">) {
  const { name } = await props.params;
  const entry = getEntry(name);
  if (!entry) notFound();
  const Demo = demos[name];
  return (
    <EmbedScope layout={entry.layout ?? "center"}>
      <Demo />
    </EmbedScope>
  );
}
