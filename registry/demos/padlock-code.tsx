"use client";

import { PadlockCode } from "@/components/ui/padlock-code";

export default function PadlockCodeDemo() {
  return (
    <div className="w-full max-w-md rounded-ui border border-border bg-surface px-5 py-8 text-center shadow-ui">
      <p className="display text-2xl">Check your email</p>
      <p className="mx-auto mt-2 mb-6 max-w-xs text-sm text-muted">We sent a six digit code to ana@northwind.co</p>
      <PadlockCode label="Sign-in code" hint="For this demo the code is 314159" onComplete={(code) => code === "314159"} />
    </div>
  );
}
