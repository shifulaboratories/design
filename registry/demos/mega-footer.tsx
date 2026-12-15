import { MegaFooter } from "@/components/ui/mega-footer";
import { NewsletterSignup } from "@/components/ui/newsletter-signup";

export default function MegaFooterDemo() {
  return (
    <MegaFooter
      brand="Northwind"
      tagline="Websites, CRMs and automations for service businesses that would rather do the work than the admin."
      contact={{ label: "hello@northwind.studio", href: "#" }}
      signup={
        <NewsletterSignup
          title="One automation a week"
          note="Short teardowns. Unsubscribe anytime."
          className="max-w-sm border-0 bg-transparent p-0 shadow-none md:p-0 [&_h2]:text-base"
        />
      }
      groups={[
        { title: "Services", links: [{ label: "Websites", href: "#" }, { label: "CRM buildouts", href: "#" }, { label: "Automation", href: "#" }, { label: "AI agents", href: "#", badge: "New" }] },
        { title: "Company", links: [{ label: "About", href: "#" }, { label: "Work", href: "#" }, { label: "Careers", href: "#" }] },
        { title: "Resources", links: [{ label: "Blog", href: "#" }, { label: "Guides", href: "#" }, { label: "Templates", href: "#" }] },
      ]}
      socials={[{ label: "LinkedIn", href: "#" }, { label: "YouTube", href: "#" }, { label: "GitHub", href: "#" }]}
      legal="© 2026 Northwind Studio"
      legalLinks={[{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }]}
      wordmark="northwind"
    />
  );
}
