import type { Metadata } from "next";
import { HoverLink as Link } from "@/components/site/hover-link";
import { buttonVariants } from "@/components/ui/button";
import { BuiltByShifu } from "@/components/site/built-by-shifu";
import { LazyMount } from "@/components/site/lazy-mount";
import { PageSchema } from "@/components/site/page-schema";
import { ThemeScope } from "@/components/site/preview-theme";
import { pageMetadata } from "@/lib/seo";
import { defaultTheme } from "@/lib/themes";
// Imported one by one: the full demo map would ship every component's code to this page.
import BookingCalendar from "@/registry/demos/booking-calendar";
import DataChat from "@/registry/demos/data-chat";
import DataGrid from "@/registry/demos/data-grid";
import LineChart from "@/registry/demos/line-chart";
import Pricing from "@/registry/demos/pricing";
import TaskRows from "@/registry/demos/task-rows";

export const metadata: Metadata = pageMetadata("/");

/** `width` is how wide the demo is laid out, in px, before it is scaled to fit its card. */
const featured = [
  { name: "line-chart", title: "Line chart", Demo: LineChart, width: 860 },
  { name: "data-chat", title: "Data chat", Demo: DataChat, width: 700 },
  { name: "booking-calendar", title: "Booking calendar", Demo: BookingCalendar, width: 760 },
  { name: "data-grid", title: "Data grid", Demo: DataGrid, width: 960 },
  { name: "task-rows", title: "Task rows", Demo: TaskRows, width: 560 },
  { name: "pricing", title: "Pricing", Demo: Pricing, width: 1000 },
];

export default function Home() {
  return (
    <>
      <PageSchema path="/" />
      <section className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-5 pt-24 pb-20 md:pt-36 md:pb-28">
        <h1 className="display max-w-3xl text-6xl">
          Free React components you can copy and paste
        </h1>
        <Link href="/components" className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Browse components
        </Link>
      </section>

      <section aria-label="Featured components" className="mx-auto max-w-7xl px-5">
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map(({ name, title, Demo, width }) => (
            <li key={name} className="group relative flex flex-col gap-4">
              <ThemeScope theme={defaultTheme} className="@container relative aspect-[4/3] overflow-hidden">
                <LazyMount>
                  <div
                    className="absolute top-1/2 left-1/2 flex justify-center"
                    style={{ width, transform: `translate(-50%, -50%) scale(calc(100cqw / ${width}px))` }}
                    inert
                  >
                    <Demo />
                  </div>
                </LazyMount>
              </ThemeScope>
              <h2 className="font-medium transition-colors group-hover:text-accent">
                <Link
                  href={`/components/${name}`}
                  className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent"
                >
                  {title}
                </Link>
              </h2>
            </li>
          ))}
        </ul>
      </section>

      <BuiltByShifu />
    </>
  );
}
