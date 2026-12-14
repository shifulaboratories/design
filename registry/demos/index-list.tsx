import { IndexList } from "@/components/ui/index-list";

export default function IndexListDemo() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <IndexList
        entries={[
          { title: "VentureCapital.Gold", description: "Building and running a venture capital firm.", meta: "Property · Rung 1", status: { label: "Live", tone: "success" }, href: "#" },
          { title: "PrivateEquity.Tools", description: "The PE operating stack.", meta: "Property · Rung 2", status: { label: "Live", tone: "success" }, href: "#" },
          { title: "Hired.tools", description: "Resume, pipeline and contacts in one place.", meta: "Tool · Rung 3", status: { label: "Live", tone: "success" }, href: "#" },
          { title: "Restaurants", description: "Front of house to back office.", meta: "Property · Rung 2", status: { label: "Building", tone: "accent" } },
          { title: "Lawyers", description: "The stack for running a practice.", meta: "Property · Rung 1", status: { label: "Soon", tone: "neutral" } },
        ]}
      />
    </div>
  );
}
