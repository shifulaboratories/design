import { Gauge, Layers, Plug, ShieldCheck, Workflow, Zap } from "lucide-react";
import { CtaBanner } from "@/components/ui/cta-banner";
import { FeatureGrid } from "@/components/ui/feature-grid";
import { Hero } from "@/components/ui/hero";
import { LogoCloud } from "@/components/ui/logo-cloud";
import { Navbar } from "@/components/ui/navbar";
import { SiteFooter } from "@/components/ui/site-footer";
import { Testimonial } from "@/components/ui/testimonial-wall";

/**
 * Landing page: nav, hero, logos, features, a quote, a CTA and a footer.
 * Built from navbar, hero, logo-cloud, feature-grid, testimonial-wall, cta-banner and site-footer.
 */

const links = [
  { label: "Product", href: "#" },
  { label: "Customers", href: "#" },
  { label: "Pricing", href: "#" },
  { label: "Docs", href: "#" },
];

export default function LandingPage() {
  return (
    <div className="flex w-full flex-col">
      <Navbar brand="RELAY" links={links} cta={{ label: "Start free", href: "#" }} />
      <Hero
        eyebrow="Operations, automated"
        title={["Your back office,", "on autopilot."]}
        description="Relay connects your CRM, inbox and billing, then runs the busywork for you: follow-ups, handoffs, invoices and reports."
        primary={{ label: "Start free", href: "#" }}
        secondary={{ label: "See how it works", href: "#" }}
      />
      <LogoCloud
        label="Running the busywork at"
        items={["Harbor Coffee", "Linden Dental", "Okafor Builders", "Northwind", "Brightline Solar", "Elm Court"]}
      />
      <FeatureGrid
        eyebrow="What it does"
        title="Every handoff, handled."
        features={[
          { icon: <Workflow />, title: "Workflows", description: "Trigger on any CRM change and run the next five steps without a person." },
          { icon: <Plug />, title: "Connectors", description: "HubSpot, Gmail, Stripe, Slack and 40 more, set up in minutes." },
          { icon: <Gauge />, title: "Run log", description: "Every run is logged with inputs, outputs and time saved." },
          { icon: <ShieldCheck />, title: "Approvals", description: "Anything risky waits for a person to say yes." },
          { icon: <Layers />, title: "Templates", description: "Start from proven playbooks for sales, onboarding and billing." },
          { icon: <Zap />, title: "Fast", description: "Most runs finish in under two seconds." },
        ]}
      />
      <Testimonial
        quote="We cut our weekly admin from twelve hours to one. Nobody misses the spreadsheets."
        name="Dana Whitfield"
        role="COO · Brightline Solar"
      />
      <CtaBanner
        title="Hand off the busywork this week."
        description="Free for your first 1,000 runs. No card needed."
        action={{ label: "Start free", href: "#" }}
      />
      <SiteFooter
        brand="RELAY"
        tagline="Operations, automated."
        groups={[
          { title: "Product", links: [{ label: "Workflows", href: "#" }, { label: "Connectors", href: "#" }, { label: "Pricing", href: "#" }] },
          { title: "Company", links: [{ label: "About", href: "#" }, { label: "Customers", href: "#" }, { label: "Careers", href: "#" }] },
        ]}
        legal="© 2026 Relay"
      />
    </div>
  );
}
