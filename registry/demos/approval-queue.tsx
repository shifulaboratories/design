import { ApprovalQueue } from "@/components/ui/approval-queue";

export default function ApprovalQueueDemo() {
  return (
    <ApprovalQueue
      items={[
        { id: "1", type: "Expense", title: "Van tyres", amount: "$640.00", requester: "Marco Diaz", age: "2h", note: "Rear pair failed inspection" },
        { id: "2", type: "Discount", title: "15% off Harbor Dental retainer", requester: "Priya Nair", age: "5h", flag: "Over 10% limit", note: "Annual prepay" },
        { id: "3", type: "Time off", title: "23 to 27 Dec", amount: "3 days", requester: "Ola Morales", age: "1d" },
        { id: "4", type: "Purchase order", title: "Copper fittings, Ferguson", amount: "$2,180.50", requester: "Sam Dhillon", age: "2d", note: "Elm Court job" },
      ]}
    />
  );
}
