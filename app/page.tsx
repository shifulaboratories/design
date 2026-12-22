import type { Metadata } from "next";
import { HoverLink as Link } from "@/components/site/hover-link";
import { buttonVariants } from "@/components/ui/button";
import { BuiltByShifu } from "@/components/site/built-by-shifu";
import { ComponentCard } from "@/components/site/component-card";
import { PageSchema } from "@/components/site/page-schema";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/");

const featured = [
  ["line-chart", "Line chart"],
  ["data-chat", "Data chat"],
  ["booking-calendar", "Booking calendar"],
  ["data-grid", "Data grid"],
  ["deal-pipeline", "Deal pipeline"],
  ["pricing", "Pricing"],
];

export default function Home() {
  return (
    <>
      <PageSchema path="/" />
      <section className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 pt-24 pb-20 md:pt-36 md:pb-28">
        <h1 className="display max-w-3xl text-6xl">Free React components you can copy and paste</h1>
        <Link href="/components" className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Browse components
        </Link>
      </section>

      <section aria-label="Featured components" className="mx-auto max-w-7xl px-5">
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map(([name, title], i) => (
            <li key={name}>
              <ComponentCard name={name} title={title} eager={i < 3} />
            </li>
          ))}
        </ul>
      </section>

      <BuiltByShifu />
    </>
  );
}
