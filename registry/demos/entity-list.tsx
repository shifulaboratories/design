import { EntityList } from "@/components/ui/entity-list";

export default function EntityListDemo() {
  return (
    <EntityList
      className="max-w-2xl"
      title="Candidates"
      count={128}
      filters={[
        { label: "All", value: "all" },
        { label: "Interviewing", value: "interview", count: 3 },
        { label: "Offer", value: "offer", count: 2 },
      ]}
      showRowActions
      rows={[
        { name: "Amara Nwosu", secondary: "Staff engineer · Lisbon", value: "$186,000", valueHint: "ask", status: "Offer out", tone: "success", group: "offer" },
        { name: "Felix Hartmann", secondary: "Product designer · Berlin", value: "$142,000", valueHint: "ask", status: "Final round", tone: "accent", group: "interview" },
        { name: "Grace Liang", secondary: "Data analyst · Toronto", value: "$118,500", valueHint: "ask", status: "Screen", tone: "neutral", group: "interview" },
        { name: "Owen Barrett", secondary: "Solutions engineer · Austin", value: "$161,000", valueHint: "ask", status: "No reply 9d", tone: "warning", group: "interview" },
        { name: "Sofia Marín", secondary: "Engineering manager · Madrid", value: "$204,000", valueHint: "ask", status: "Signed", tone: "success", group: "offer" },
      ]}
    />
  );
}
