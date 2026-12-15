"use client";

import * as React from "react";
import { Archive, Copy, Link2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export default function DropdownMenuDemo() {
  const [sort, setSort] = React.useState("updated");
  const [show, setShow] = React.useState({ archived: false, mine: true });
  return (
    <div className="flex min-h-[340px] w-full max-w-xl flex-wrap items-start justify-center gap-6 pt-2">
      <DropdownMenu
        label="Sort and filter"
        items={[
          { type: "label", label: "Sort by" },
          ...[
            { id: "updated", label: "Last updated" },
            { id: "created", label: "Date created" },
            { id: "name", label: "Name" },
          ].map((o) => ({ type: "radio" as const, label: o.label, checked: sort === o.id, onSelect: () => setSort(o.id) })),
          { type: "separator" },
          { type: "label", label: "Show" },
          { type: "checkbox", label: "Only mine", checked: show.mine, onCheckedChange: (v) => setShow((s) => ({ ...s, mine: v })) },
          { type: "checkbox", label: "Archived", checked: show.archived, onCheckedChange: (v) => setShow((s) => ({ ...s, archived: v })) },
        ]}
      />
      <DropdownMenu
        label="Project actions"
        defaultOpen
        align="end"
        triggerContent={<MoreHorizontal aria-hidden className="m-2 size-4" />}
        triggerClassName="border border-border bg-surface shadow-ui"
        items={[
          { label: "Rename", icon: <Pencil />, shortcut: "R" },
          { label: "Duplicate", icon: <Copy />, shortcut: "⌘D" },
          { label: "Copy link", icon: <Link2 />, shortcut: "⌘L" },
          { label: "Archive", icon: <Archive />, disabled: true },
          { type: "separator" },
          { label: "Delete", icon: <Trash2 />, danger: true, shortcut: "⌫" },
        ]}
      />
    </div>
  );
}
