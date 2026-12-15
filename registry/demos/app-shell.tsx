"use client";

import * as React from "react";
import { BarChart3, Briefcase, Home, Inbox, LifeBuoy, LogOut, Settings, Users, Zap } from "lucide-react";
import { AppShell } from "@/components/ui/app-shell";
import { AppTopbar } from "@/components/ui/app-topbar";
import { CommandDialog } from "@/components/ui/command-dialog";

export default function AppShellDemo() {
  const [palette, setPalette] = React.useState(false);
  return (
    <div className="h-[600px] w-full overflow-hidden rounded-ui border border-border">
      <AppShell
        contained
        landmarks={false}
        brand={{ name: "Northwind", logo: <Zap />, href: "#" }}
        nav={[
          {
            items: [
              { label: "Home", icon: <Home />, href: "#" },
              { label: "Inbox", icon: <Inbox />, href: "#", count: 4 },
              { label: "Deals", icon: <Briefcase />, href: "#", active: true, count: 28 },
              { label: "Contacts", icon: <Users />, href: "#" },
            ],
          },
          {
            label: "Workspace",
            items: [
              { label: "Reports", icon: <BarChart3 />, href: "#" },
              { label: "Settings", icon: <Settings />, href: "#" },
            ],
          },
        ]}
        sidebarFooter={
          <a href="#" className="flex items-center gap-2 rounded-[calc(var(--radius)*0.6)] px-1 py-1 text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            <LifeBuoy aria-hidden className="size-4" />
            Help and docs
          </a>
        }
        topbar={
          <AppTopbar
            breadcrumbs={[{ label: "Sales", href: "#" }, { label: "Deals" }]}
            search={{ label: "Search…", keys: ["⌘", "K"], onClick: () => setPalette(true) }}
            notifications={{ count: 2 }}
            user={{ name: "Ana Ruiz" }}
            userMenu={[{ label: "Settings", icon: <Settings /> }, { type: "separator" }, { label: "Sign out", icon: <LogOut /> }]}
          />
        }
        mainClassName="p-5"
      >
        <h2 className="display text-xl">Deals</h2>
        <p className="mt-1 text-sm text-muted">28 open · $412,500 in pipeline</p>
        <div aria-hidden className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="h-24 rounded-ui bg-surface-2" />
          <div className="h-24 rounded-ui bg-surface-2" />
          <div className="h-24 rounded-ui bg-surface-2" />
          <div className="h-64 rounded-ui bg-surface-2/70 sm:col-span-3" />
        </div>
        <CommandDialog
          contained
          open={palette}
          onOpenChange={setPalette}
          onSelect={() => {}}
          groups={[
            {
              label: "Go to",
              items: [
                { id: "home", label: "Home", icon: <Home /> },
                { id: "deals", label: "Deals", icon: <Briefcase /> },
                { id: "contacts", label: "Contacts", icon: <Users /> },
              ],
            },
          ]}
        />
      </AppShell>
    </div>
  );
}
