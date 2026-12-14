import { InvoiceTable } from "@/components/ui/invoice-table";

export default function InvoiceTableDemo() {
  return (
    <InvoiceTable
      invoices={[
        { id: "1", number: "INV-1048", client: "Harbor Dental", issued: "8 Dec", due: "22 Dec", amount: 4200, status: "open" },
        { id: "2", number: "INV-1047", client: "Elm Court HOA", issued: "1 Dec", due: "15 Dec", amount: 1860, status: "open" },
        { id: "3", number: "INV-1044", client: "Northside Plumbing", issued: "18 Nov", due: "2 Dec", amount: 6500, status: "overdue", late: "12d" },
        { id: "4", number: "INV-1041", client: "Kim & Alvarez LLP", issued: "10 Nov", due: "24 Nov", amount: 3150, status: "overdue", late: "20d" },
        { id: "5", number: "INV-1039", client: "Bright Path Clinic", issued: "3 Nov", due: "17 Nov", amount: 8900, status: "paid" },
        { id: "6", number: "INV-1049", client: "Morales Landscaping", issued: "–", due: "–", amount: 2400, status: "draft" },
      ]}
    />
  );
}
