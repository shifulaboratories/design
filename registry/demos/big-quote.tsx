import { BigQuote } from "@/components/ui/big-quote";

export default function BigQuoteDemo() {
  return (
    <BigQuote
      quote="They found eleven hours a week we didn't know we were losing, then gave them back."
      name="Dana Ruiz"
      role="Operations lead, Northwind Dental"
      figure={{ value: "11h", label: "Saved every week" }}
    />
  );
}
