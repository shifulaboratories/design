"use client";
import * as React from "react";
import { WaxSeal } from "@/components/ui/wax-seal";

export default function WaxSealDemo() {
  const [sealed, setSealed] = React.useState(true);
  return (
    <section className="relative w-full max-w-lg rounded-ui border border-border bg-surface p-7 pb-9 text-foreground shadow-ui">
      <h3 className="display text-3xl">Letter of agreement</h3>
      <p className="mt-3 max-w-[42ch] leading-relaxed">Shifu Studio designs and builds the spring campaign for Northwind by March 14. Half is paid now, and half on delivery.</p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-medium">Ana Ruiz</p>
          <p className="text-sm text-muted">Director, Northwind</p>
          <p className="mt-4 text-sm">{sealed ? "Sealed today. Press it to break the seal." : "Press the ring to seal it."}</p>
        </div>
        <WaxSeal initials="S" defaultSealed label="Seal the agreement" sealedLabel="Agreement sealed" onSealedChange={setSealed} className="-m-4" />
      </div>
    </section>
  );
}
