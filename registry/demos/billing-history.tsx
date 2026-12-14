import { BillingHistory } from "@/components/ui/billing-history";

export default function BillingHistoryDemo() {
  return (
    <BillingHistory
      className="max-w-3xl"
      subtitle="Relaywave workspace · billed monthly"
      paymentMethod={{ brand: "Visa", last4: "4242", expires: "08/28" }}
      updateHref="#"
      invoices={[
        { id: "6", date: "Dec 1, 2026", number: "RW-2026-0412", description: "Scale plan · 25 seats", amount: "$1,225.00", status: "due", downloadHref: "#" },
        { id: "5", date: "Nov 1, 2026", number: "RW-2026-0371", description: "Scale plan · 25 seats", amount: "$1,225.00", status: "paid", downloadHref: "#" },
        { id: "4", date: "Oct 14, 2026", number: "RW-2026-0338", description: "Extra inbox add-on, prorated", amount: "$36.40", status: "refunded", downloadHref: "#" },
        { id: "3", date: "Oct 1, 2026", number: "RW-2026-0322", description: "Scale plan · 22 seats", amount: "$1,078.00", status: "failed", downloadHref: "#" },
        { id: "2", date: "Sep 1, 2026", number: "RW-2026-0287", description: "Scale plan · 22 seats", amount: "$1,078.00", status: "paid", downloadHref: "#" },
      ]}
    />
  );
}
