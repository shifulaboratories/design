"use client";

import * as React from "react";
import { BarChart3, Briefcase, Home, Inbox, LogOut, Settings, Users, Zap } from "lucide-react";
import { AppShell, AppTopbar, PageHeader } from "@/components/ui/app-shell";
import { CommandDialog } from "@/components/ui/command-dialog";
import { Progress } from "@/components/ui/progress";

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
          <div className="flex flex-col gap-2 px-1 text-xs">
            <p className="flex justify-between">
              <span className="font-medium">Contacts</span>
              <span className="text-muted tabular-nums">7,240 / 10,000</span>
            </p>
            <Progress value={72} label="Contacts used" />
          </div>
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
        <PageHeader
          title="Deals"
          status={{ label: "On track", tone: "success" }}
          description="28 open, $412,500 in pipeline."
          primaryAction={{ label: "New deal", href: "#" }}
          tabs={[
            { label: "Pipeline", href: "#", active: true },
            { label: "Forecast", href: "#" },
            { label: "Lost", href: "#", count: 6 },
          ]}
        />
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
