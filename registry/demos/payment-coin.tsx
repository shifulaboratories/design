"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { PaymentCoin, type PaymentStatus } from "@/components/ui/payment-coin";

export default function PaymentCoinDemo() {
  const [status, setStatus] = React.useState<PaymentStatus>("processing");
  const [ending, setEnding] = React.useState<PaymentStatus>("paid");
  React.useEffect(() => {
    if (status !== "processing") return;
    const timer = setTimeout(() => setStatus(ending), 1900);
    return () => clearTimeout(timer);
  }, [status, ending]);
  const pay = (next: PaymentStatus) => {
    setEnding(next);
    setStatus("processing");
  };

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <PaymentCoin status={status} amount="$248.00" to="Northwind Studio" />
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" disabled={status === "processing"} onClick={() => pay("paid")}>Pay again</Button>
        <Button size="sm" variant="outline" disabled={status === "processing"} onClick={() => pay("declined")}>Try a bad card</Button>
      </div>
    </div>
  );
}
