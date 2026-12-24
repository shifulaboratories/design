"use client";

import * as React from "react";
import { CreditCard } from "@/components/ui/credit-card";
import { Field, Input } from "@/components/ui/input";

export default function CreditCardDemo() {
  const [card, setCard] = React.useState({ number: "4242 4242 4242 4242", name: "Ana Ruiz", expiry: "08/29", cvc: "123" });
  const [back, setBack] = React.useState(false);
  const set = (key: keyof typeof card) => (e: React.ChangeEvent<HTMLInputElement>) => setCard({ ...card, [key]: e.target.value });

  return (
    <div className="grid w-full max-w-3xl items-center gap-10 grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))]">
      <CreditCard issuer="Northbank" {...card} flipped={back} onFlippedChange={setBack} className="mx-auto" />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Card number" className="col-span-2">
          <Input inputMode="numeric" maxLength={19} value={card.number} onChange={set("number")} />
        </Field>
        <Field label="Name on card" className="col-span-2">
          <Input value={card.name} onChange={set("name")} />
        </Field>
        <Field label="Expiry">
          <Input maxLength={5} value={card.expiry} onChange={set("expiry")} />
        </Field>
        <Field label="Security code">
          <Input inputMode="numeric" maxLength={4} value={card.cvc} onChange={set("cvc")} onFocus={() => setBack(true)} onBlur={() => setBack(false)} />
        </Field>
      </div>
    </div>
  );
}
