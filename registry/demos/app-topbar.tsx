"use client";

import { LogOut, Plus, Settings, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { AppTopbar } from "@/components/ui/app-topbar";

export default function AppTopbarDemo() {
  return (
    <div className="min-h-[300px] w-full max-w-4xl">
      <div className="rounded-ui border border-border bg-surface">
        <AppTopbar
          className="rounded-t-ui"
          breadcrumbs={[{ label: "Projects", href: "#" }, { label: "Atlas", href: "#" }, { label: "Roadmap" }]}
          search={{ label: "Search…", keys: ["⌘", "K"], onClick: () => {} }}
          actions={
            <button type="button" className={buttonVariants({ size: "sm", className: "hidden sm:inline-flex" })}>
              <Plus aria-hidden className="size-4" />
              New task
            </button>
          }
          notifications={{ count: 3, onClick: () => {} }}
          user={{ name: "Priya Desai", email: "priya@lumen.dev" }}
          userMenu={[
            { label: "Profile", icon: <User />, href: "#" },
            { label: "Settings", icon: <Settings />, shortcut: "⌘," },
            { type: "separator" },
            { label: "Sign out", icon: <LogOut /> },
          ]}
        />
        <div aria-hidden className="grid grid-cols-3 gap-3 p-4">
          <div className="h-20 rounded-ui bg-surface-2" />
          <div className="h-20 rounded-ui bg-surface-2" />
          <div className="h-20 rounded-ui bg-surface-2" />
        </div>
      </div>
    </div>
  );
}
