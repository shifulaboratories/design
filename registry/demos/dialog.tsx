"use client";

import * as React from "react";
import { PanelRight, Trash2, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmDialog, Dialog, Drawer } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function DialogDemo() {
  const [role, setRole] = React.useState("member");
  return (
    <div className="relative h-[520px] w-full max-w-3xl overflow-hidden rounded-ui border border-border bg-background p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Dialog
          contained
          defaultOpen
          trigger={
            <button type="button" className={buttonVariants({ size: "sm" })}>
              <UserPlus aria-hidden className="size-4" />
              Invite teammate
            </button>
          }
          title="Invite a teammate"
          description="They'll get an email with a link to join the Atlas workspace."
          footer={(close) => (
            <>
              <button type="button" onClick={close} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Cancel
              </button>
              <button type="button" onClick={close} className={buttonVariants({ size: "sm" })}>
                Send invite
              </button>
            </>
          )}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="invite-email" className="text-sm font-medium">
                Email
              </label>
              <Input id="invite-email" type="email" placeholder="name@company.com" defaultValue="sam@northwind.io" />
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium">Role</legend>
              {[
                { value: "member", label: "Member", hint: "Can view and edit projects" },
                { value: "admin", label: "Admin", hint: "Can also manage billing and people" },
              ].map((r) => (
                <label key={r.value} className="flex items-start gap-2.5 rounded-[calc(var(--radius)*0.7)] border border-border p-3 has-checked:border-accent">
                  <input type="radio" name="invite-role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="mt-0.5 accent-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
                  <span>
                    <span className="block font-medium">{r.label}</span>
                    <span className="text-muted">{r.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </div>
        </Dialog>
        <ConfirmDialog
          contained
          tone="danger"
          trigger={
            <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Trash2 aria-hidden className="size-4" />
              Delete project
            </button>
          }
          title="Delete Atlas?"
          description="This removes the project, its 214 tasks and all files for everyone. You can't undo it."
          confirmLabel="Delete project"
          onConfirm={() => new Promise((r) => setTimeout(r, 700))}
        />
        <Drawer
          contained
          width="20rem"
          title="Northwind renewal"
          description="Proposal · $48,000 · closes Jan 30"
          trigger={
            <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <PanelRight aria-hidden className="size-4" />
              Open drawer
            </button>
          }
          footer={(close) => (
            <button type="button" onClick={close} className={buttonVariants({ size: "sm" })}>
              Move to negotiation
            </button>
          )}
        >
          <p className="text-muted">Next step: pricing call, Thursday at 2pm.</p>
        </Drawer>
      </div>
      <div aria-hidden className="mt-6 grid grid-cols-3 gap-3">
        <div className="h-24 rounded-ui bg-surface-2" />
        <div className="h-24 rounded-ui bg-surface-2" />
        <div className="h-24 rounded-ui bg-surface-2" />
        <div className="col-span-3 h-40 rounded-ui bg-surface-2/70" />
      </div>
    </div>
  );
}
