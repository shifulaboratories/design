"use client";

import { BarChart3, Briefcase, FilePlus2, Home, Moon, Search, Settings, UserPlus, Users } from "lucide-react";
import { CommandDialog } from "@/components/ui/command-dialog";

export default function CommandDialogDemo() {
  return (
    <div className="relative h-[480px] w-full max-w-3xl overflow-hidden rounded-ui border border-border bg-background p-4">
      <CommandDialog
        contained
        defaultOpen
        onSelect={() => {}}
        trigger={
          <button
            type="button"
            className="flex h-9 w-64 max-w-full items-center gap-2 rounded-control border border-border bg-surface px-3 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Search aria-hidden className="size-4" />
            <span className="flex-1 text-left">Search…</span>
            <kbd className="font-sans text-xs">⌘K</kbd>
          </button>
        }
        groups={[
          {
            label: "Go to",
            items: [
              { id: "home", label: "Home", icon: <Home />, hint: "/", shortcut: ["G", "H"] },
              { id: "deals", label: "Deals", icon: <Briefcase />, hint: "/deals", shortcut: ["G", "D"], keywords: ["pipeline", "opportunities"] },
              { id: "contacts", label: "Contacts", icon: <Users />, hint: "/contacts", keywords: ["people", "crm"] },
              { id: "reports", label: "Reports", icon: <BarChart3 />, hint: "/reports" },
            ],
          },
          {
            label: "Actions",
            items: [
              { id: "new-deal", label: "Create deal", icon: <FilePlus2 />, shortcut: ["C"] },
              { id: "invite", label: "Invite teammate", icon: <UserPlus /> },
              { id: "theme", label: "Switch to dark mode", icon: <Moon />, keywords: ["theme", "night"] },
              { id: "settings", label: "Open settings", icon: <Settings />, shortcut: ["⌘", ","] },
            ],
          },
        ]}
      />
      <div aria-hidden className="mt-6 grid grid-cols-3 gap-3">
        <div className="h-24 rounded-ui bg-surface-2" />
        <div className="h-24 rounded-ui bg-surface-2" />
        <div className="h-24 rounded-ui bg-surface-2" />
      </div>
    </div>
  );
}
