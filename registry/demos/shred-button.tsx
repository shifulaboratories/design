"use client";

import * as React from "react";
import { ShredButton } from "@/components/ui/shred-button";

const files = [
  { name: "Northwind contract", detail: "Signed March 2024", total: "$18,400" },
  { name: "Old price list", detail: "Replaced in August", total: "$2,150" },
  { name: "Hazel Studio quote", detail: "Expired last week", total: "$7,900" },
];

export default function ShredButtonDemo() {
  const [at, setAt] = React.useState(0);
  const file = files[at % files.length];
  return (
    <div className="w-full max-w-xs">
      <ShredButton label="Delete file" onDelete={() => setAt((n) => n + 1)}>
        <div className="border border-border bg-surface p-5 pb-7 shadow-ui">
          <p className="font-medium">{file.name}</p>
          <p className="mt-0.5 text-sm text-muted">{file.detail}</p>
          <div className="mt-5 space-y-2">
            {[100, 92, 97, 64].map((w) => (
              <div key={w} className="h-1.5 rounded-full bg-foreground/12" style={{ width: `${w}%` }} />
            ))}
          </div>
          <p className="mt-5 flex justify-between text-sm">
            <span className="text-muted">Total</span>
            <span className="font-medium tabular-nums">{file.total}</span>
          </p>
        </div>
      </ShredButton>
    </div>
  );
}
