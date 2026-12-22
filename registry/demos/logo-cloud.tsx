import { LogoCloud, LogoWall } from "@/components/ui/logo-cloud";

export default function LogoCloudDemo() {
  return (
    <>
      <LogoCloud label="Trusted by" items={["Northside", "Halden & Co", "Brightpath", "Kitefield", "Marrow", "Oakline", "Tidewell"]} />
      <LogoWall
        title="Trusted by teams who'd rather not do it by hand"
        stat={{ value: "40+", label: "businesses automated" }}
        logos={[
          { name: "Northside", caption: "Trades", href: "#" },
          { name: "Halden & Co", caption: "Law" },
          { name: "Brightpath", caption: "Clinics" },
          { name: "Kitefield", caption: "Logistics" },
          { name: "Marrow", caption: "Agency" },
          { name: "Oakline", caption: "Property", href: "#" },
          { name: "Tidewell", caption: "Accounting" },
          { name: "Lumen", caption: "SaaS" },
        ]}
      />
    </>
  );
}
