"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { VaultUnlock } from "@/components/ui/vault-unlock";

export default function VaultUnlockDemo() {
  const [open, setOpen] = React.useState(false);
  return (
    <VaultUnlock open={open} onOpenChange={setOpen} label="Open your early access" className="w-full max-w-xl">
      <div className="max-w-xs text-center">
        <p className="text-sm text-muted">Early access</p>
        <h3 className="display mt-2 text-4xl">You are in</h3>
        <p className="mt-3 text-muted">You are one of the first 200 people inside. This code brings a friend.</p>
        <p className="mt-5 rounded-control border border-border bg-surface px-4 py-3 font-mono text-lg tracking-widest">NORTH-7Q4K</p>
        <Button variant="outline" size="sm" className="mt-5" onClick={() => setOpen(false)}>Lock it again</Button>
      </div>
    </VaultUnlock>
  );
}
