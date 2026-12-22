import { Bot, Database, Globe, LineChart, Workflow, BookOpen, FileText } from "lucide-react";
import { Navbar } from "@/components/ui/navbar";

export default function NavbarDemo() {
  return (
    <div className="flex min-h-[26rem] w-full flex-col justify-between gap-8 pb-6">
      <Navbar
        brand="Northwind"
        links={[
          {
            label: "Services",
            groups: [
              {
                title: "Build",
                links: [
                  { label: "Websites", href: "#", description: "Fast marketing sites you can edit", icon: <Globe /> },
                  { label: "CRM buildouts", href: "#", description: "One record for every lead and client", icon: <Database /> },
                ],
              },
              {
                title: "Automate",
                links: [
                  { label: "Workflows", href: "#", description: "Hand-offs that run themselves", icon: <Workflow /> },
                  { label: "AI agents", href: "#", description: "Triage, drafting and follow-up", icon: <Bot /> },
                  { label: "Reporting", href: "#", description: "Dashboards fed by live data", icon: <LineChart /> },
                ],
              },
            ],
            feature: { eyebrow: "Case study", title: "How a 12-person firm got 20 hours back a week", href: "#" },
          },
          {
            label: "Resources",
            groups: [
              {
                title: "Learn",
                links: [
                  { label: "Guides", href: "#", description: "Step-by-step setups", icon: <BookOpen /> },
                  { label: "Templates", href: "#", description: "Copy our starting points", icon: <FileText /> },
                ],
              },
            ],
          },
          { label: "Work", href: "#" },
          { label: "Pricing", href: "#" },
        ]}
        signIn={{ label: "Client login", href: "#" }}
        cta={{ label: "Book a call", href: "#" }}
      />
      <Navbar
        floating
        brand="Kitefield"
        links={[
          { label: "Product", href: "#" },
          { label: "Customers", href: "#" },
          { label: "Pricing", href: "#" },
        ]}
        cta={{ label: "Get a demo", href: "#" }}
      />
    </div>
  );
}
