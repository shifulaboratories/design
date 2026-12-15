"use client";

import { Building2, Calendar, Mail, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";

const rows = [
  { name: "Northwind renewal", amount: "$48,000", stage: "Proposal" },
  { name: "Lumen expansion", amount: "$22,500", stage: "Discovery" },
  { name: "Atlas pilot", amount: "$9,800", stage: "Negotiation" },
];

export default function DrawerDemo() {
  return (
    <div className="relative h-[460px] w-full max-w-3xl overflow-hidden rounded-ui border border-border bg-background p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Open deals</h3>
        <Drawer
          side="bottom"
          contained
          title="Filters"
          trigger={
            <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Filters
            </button>
          }
          footer={(close) => (
            <button type="button" onClick={close} className={buttonVariants({ size: "sm" })}>
              Show 12 deals
            </button>
          )}
        >
          <p className="text-muted">Stage, owner and amount filters go here.</p>
        </Drawer>
      </div>
      <ul aria-hidden className="mt-4 divide-y divide-border rounded-ui border border-border bg-surface text-sm">
        {rows.map((r) => (
          <li key={r.name} className="flex justify-between px-4 py-3">
            <span>{r.name}</span>
            <span className="text-muted">{r.amount}</span>
          </li>
        ))}
      </ul>
      <Drawer
        contained
        defaultOpen
        side="right"
        width="22rem"
        title="Northwind renewal"
        description="Proposal · $48,000 · closes Jan 30"
        footer={(close) => (
          <>
            <button type="button" onClick={close} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Close
            </button>
            <button type="button" onClick={close} className={buttonVariants({ size: "sm" })}>
              Move to negotiation
            </button>
          </>
        )}
      >
        <dl className="flex flex-col gap-3.5">
          {[
            { icon: <Building2 />, label: "Company", value: "Northwind Traders" },
            { icon: <Mail />, label: "Contact", value: "ana@northwind.io" },
            { icon: <Phone />, label: "Phone", value: "+1 415 555 0132" },
            { icon: <Calendar />, label: "Next step", value: "Pricing call, Thu 2pm" },
          ].map((f) => (
            <div key={f.label} className="grid grid-cols-[2rem_1fr] items-center gap-x-3">
              <dt className="contents">
                <span aria-hidden className="row-span-2 grid size-8 place-items-center rounded-[calc(var(--radius)*0.6)] bg-surface-2 text-muted [&>svg]:size-4">
                  {f.icon}
                </span>
                <span className="text-xs text-muted">{f.label}</span>
              </dt>
              <dd className="col-start-2 font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      </Drawer>
    </div>
  );
}
