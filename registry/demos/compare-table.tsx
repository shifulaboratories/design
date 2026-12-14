import { CompareTable } from "@/components/ui/compare-table";

export default function CompareTableDemo() {
  return (
    <CompareTable
      eyebrow="For freight brokers"
      title="Same loads."
      titleMuted="Half the phone calls."
      description="What a day on the desk looks like before and after your board does the chasing."
      beforeLabel="Spreadsheets and phone"
      afterLabel="With Linehaul"
      rows={[
        { task: "Cover a load", before: "Call 8–12 carriers off a saved list", after: "Matched carriers ranked by lane history, booked in two clicks" },
        { task: "Check calls", before: "Phone the driver every four hours", after: "Live ELD pings, alerts only when a load runs late" },
        { task: "Proof of delivery", before: "Wait for a photo by text, then re-key it", after: "POD read and attached to the invoice automatically" },
        { task: "Invoice the shipper", before: "Friday afternoon, by hand", after: "Sent the moment the POD clears" },
        { task: "Pay the carrier", before: "Net 30, plus two follow-up emails", after: "Quick-pay in 48 hours with status they can see" },
      ]}
    />
  );
}
