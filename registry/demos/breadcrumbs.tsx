import { Home } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export default function BreadcrumbsDemo() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <Breadcrumbs items={[{ label: "Projects", href: "#" }, { label: "Atlas", href: "#" }, { label: "Settings" }]} />
      <Breadcrumbs
        separator="slash"
        items={[{ label: "Home", href: "#", icon: <Home /> }, { label: "Docs", href: "#" }, { label: "Components", href: "#" }, { label: "Breadcrumbs" }]}
      />
      <Breadcrumbs
        maxItems={4}
        items={[
          { label: "Northwind", href: "#" },
          { label: "Sales", href: "#" },
          { label: "Pipelines", href: "#" },
          { label: "Enterprise", href: "#" },
          { label: "Q1 renewals", href: "#" },
          { label: "Lumen expansion" },
        ]}
      />
    </div>
  );
}
