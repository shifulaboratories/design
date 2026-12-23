import { MetroMap, type MetroStop } from "@/components/ui/metro-map";

const stops: Record<string, MetroStop> = {
  home: { label: "Home", x: 0, y: 1 },
  tour: { label: "Tour", x: 1, y: 1, side: "above" },
  features: { label: "Features", x: 2, y: 1 },
  pricing: { label: "Pricing", x: 4, y: 1 },
  signup: { label: "Sign up", x: 6, y: 1 },
  stories: { label: "Stories", x: 3, y: 0, side: "above" },
  blog: { label: "Blog", x: 1, y: 0, side: "above" },
  careers: { label: "Careers", x: 5, y: 0, side: "above" },
  docs: { label: "Docs", x: 3, y: 2 },
  status: { label: "Status", x: 1, y: 2 },
  support: { label: "Support", x: 5, y: 2 },
};
const lines = [
  { name: "Visitors", stops: ["home", "tour", "features", "pricing", "signup"] },
  { name: "Readers", stops: ["blog", "stories", "pricing", "careers"] },
  { name: "Customers", stops: ["status", "features", "docs", "support", "signup"] },
];

export default function MetroMapDemo() {
  return (
    <div data-thumb-scroll="0" className="mx-auto w-full max-w-5xl px-4 py-16">
      <MetroMap label="Site map" stops={stops} lines={lines} defaultStop="features" />
    </div>
  );
}
