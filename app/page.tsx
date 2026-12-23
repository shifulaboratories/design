import type { Metadata } from "next";
import Home from "@/company/home";
import { PageSchema } from "@/components/site/page-schema";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/");

/** The home page belongs to whoever runs the library: see company/home. */
export default function HomePage() {
  return (
    <>
      <PageSchema path="/" />
      <Home />
    </>
  );
}
