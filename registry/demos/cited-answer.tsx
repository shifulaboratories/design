import { Copy, Flag } from "lucide-react";
import { CitedAnswer } from "@/components/ui/cited-answer";

export default function CitedAnswerDemo() {
  return (
    <CitedAnswer
      question="Does the north stairwell need work before the sale closes?"
      answer="Yes. The inspector flagged the north stairwell handrail as loose and below the required height [1], and the report lists it as a safety item to fix before transfer [2]. The lender's addendum makes safety items a condition of funding [3], so plan for the repair before closing."
      sources={[
        { title: "Inspection report – 418 Alder Ave.pdf", ref: "p. 12 · item 4.3", snippet: "Handrail at north stair secured with two of six anchors; measured height 31 in." },
        { title: "Inspection report – 418 Alder Ave.pdf", ref: "p. 3 · summary", snippet: "Safety items to be corrected prior to transfer of title." },
        { title: "Lender addendum B.pdf", ref: "p. 2 · §5(c)" },
      ]}
      reviewer={{ name: "Nadia Petrov", role: "Transaction coordinator" }}
      timestamp="Jun 9, 3:42 pm"
      actions={[
        { label: "Copy", icon: <Copy /> },
        { label: "Flag", icon: <Flag /> },
      ]}
    />
  );
}
