import { TransactionTable } from "@/components/ui/transaction-table";

export default function TransactionTableDemo() {
  return (
    <TransactionTable
      className="w-full max-w-3xl"
      openingBalance={237406.32}
      rows={[
        { id: "t1", date: "Dec 14", description: "Northwind Dental", category: "Invoice 1042", account: "Operating", amount: 4800, status: "pending" },
        { id: "t2", date: "Dec 13", description: "Gusto payroll", category: "Payroll", account: "Operating", amount: -18240.55 },
        { id: "t3", date: "Dec 12", description: "Harbor Legal LLP", category: "Invoice 1039", account: "Operating", amount: 12500 },
        { id: "t4", date: "Dec 12", description: "Amazon Web Services", category: "Software", account: "Card ··4402", amount: -1204.18, status: "failed" },
        { id: "t5", date: "Dec 11", description: "HubSpot", category: "Software", account: "Card ··4402", amount: -890 },
        { id: "t6", date: "Dec 10", description: "Ridgeway Haulage", category: "Invoice 1035", account: "Operating", amount: 9640.5 },
      ]}
    />
  );
}
