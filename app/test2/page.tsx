import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { Command } from "@/components/site/copy-button";
import { Factory } from "@/components/site/factory/factory";
import { Order } from "@/components/site/factory/order";
import { HoverLink as Link } from "@/components/site/hover-link";
import { installCommand } from "@/lib/links";
import { services } from "@/company/home/services";
import { CONTACT_URL } from "@/lib/site";
import { registry } from "@/registry";

/** One of three home pages being compared. Kept out of search engines and the sitemap. */
export const metadata: Metadata = { title: "Tiny factory", robots: { index: false, follow: false } };

/** Each service, next to an example of it from this library. The first is the page the factory just made. */
const made = [
  { ...services.web, title: "Websites", image: "/thumbs/examples/agency-site.webp", href: "/examples/agency-site" },
  { ...services.crm, title: "CRMs", image: "/thumbs/examples/crm.webp", href: "/examples/crm" },
  { ...services.ops, title: "Automations", image: "/thumbs/examples/ops-dashboard.webp", href: "/examples/ops-dashboard" },
];

export default function TinyFactory() {
  return (
    <>
      <Factory
        title="We make parts for websites"
        description={`${registry.length} free React components. Scroll to start the machine.`}
        lines={[
          { title: "Each one is poured,", detail: "It starts from your theme, so your colours are in it from the first drop." },
          { title: "pressed into shape,", detail: "One plain file that you can read, change and keep." },
          { title: "sent down the line", detail: "Buttons, charts, cards, 3D scenes. Take one or take them all." },
        ]}
        site="until it’s a website"
        paint="in any colour you like"
        command={<Command value={installCommand(["button", "stat-card", "bar-chart"])} className="w-full text-left" />}
        order="Or have us build it"
        made={made}
      >
        <Link href="/components" className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Browse components
        </Link>
        <a href="#built-by-shifu" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
          What Shifu builds
        </a>
      </Factory>
      <Order
        title="Place an order"
        description="We’re Shifu Labs, the studio that runs this factory. Tell us what you need and we’ll make it with the same parts."
        action="Tell us what you need"
        href={CONTACT_URL ?? "/"}
      />
    </>
  );
}
