import { FloatingNav } from "@/components/ui/floating-nav";

export default function FloatingNavDemo() {
  return (
    <div className="min-h-64 w-full bg-background pb-10">
      <FloatingNav
        brand="Haulwise"
        items={[
          { label: "Platform", hasMenu: true },
          { label: "Carriers", hasMenu: true },
          { label: "Resources", hasMenu: true },
          { label: "Pricing", href: "#pricing" },
        ]}
        login={{ label: "Log in", href: "#login" }}
        cta={{ label: "Get a demo", href: "#demo" }}
      />
    </div>
  );
}
