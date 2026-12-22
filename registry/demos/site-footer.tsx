import { SiteFooter } from "@/components/ui/site-footer";

export default function SiteFooterDemo() {
  return (
    <SiteFooter
      brand="Northwind"
      tagline="Websites, CRMs and automations for service businesses that would rather do the work than the admin."
      contact={{ label: "hello@northwind.studio", href: "#" }}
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
