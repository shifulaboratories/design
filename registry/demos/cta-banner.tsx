import { CtaBanner } from "@/components/ui/cta-banner";

export default function CtaBannerDemo() {
  return (
    <CtaBanner
      title="Pick a theme. Copy a section. Ship."
      description="The whole library is open source and free to use."
      action={{ label: "Browse components", href: "#" }}
    />
  );
}
