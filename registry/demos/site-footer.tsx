import { SiteFooter } from "@/components/ui/site-footer";

export default function SiteFooterDemo() {
  return (
    <SiteFooter
      brand="SHIFU LABS"
      tagline="A studio of vertical properties. Know the trade, pick the tools, do the work."
      groups={[
        { title: "Properties", links: [{ label: "VentureCapital.Gold", href: "#" }, { label: "PrivateEquity.Tools", href: "#" }, { label: "Hired.tools", href: "#" }] },
        { title: "Studio", links: [{ label: "Method", href: "#" }, { label: "Notes", href: "#" }, { label: "About", href: "#" }] },
        { title: "Open source", links: [{ label: "Design Library", href: "#" }, { label: "GitHub", href: "#" }] },
      ]}
      legal="© 2026 Shifu Labs · MIT licensed"
    />
  );
}
