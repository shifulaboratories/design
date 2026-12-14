import { DocumentReview } from "@/components/ui/document-review";

export default function DocumentReviewDemo() {
  return (
    <DocumentReview
      document={{ name: "Engagement letter – Halden & Co.pdf", kind: "Contract", pages: 6, meta: "Uploaded 4m ago" }}
      fields={[
        { label: "Client", value: "Halden & Co. LLP", page: 1, confidence: 0.99 },
        { label: "Start date", value: "Feb 1, 2027", page: 1, confidence: 0.96 },
        { label: "Monthly fee", value: "$3,500.00", page: 3, confidence: 0.94 },
        { label: "Term", value: "12 months, auto-renews", page: 4, confidence: 0.71 },
        { label: "Notice period", value: "30 days", page: 5, confidence: 0.58 },
      ]}
      issues={[
        { severity: "high", title: "Unlimited liability clause", detail: "No cap on damages in §9.2; our standard is 12 months of fees.", page: 5 },
        { severity: "low", title: "Signature block undated", page: 6 },
      ]}
    />
  );
}
