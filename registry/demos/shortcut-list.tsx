import { Kbd, ShortcutList } from "@/components/ui/shortcut-list";

export default function ShortcutListDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p className="flex items-center gap-2 text-sm text-muted">
        Press <Kbd>⌘</Kbd>
        <Kbd>K</Kbd> to search anywhere
      </p>
      <ShortcutList
        groups={[
          {
            title: "Navigation",
            items: [
              { label: "Search", keys: ["⌘", "K"] },
              { label: "Go to inbox", keys: ["G", "I"], sequence: true },
              { label: "Go to my issues", keys: ["G", "M"], sequence: true },
            ],
          },
          {
            title: "Issues",
            items: [
              { label: "Create issue", keys: ["C"] },
              { label: "Assign to me", keys: ["I"] },
              { label: "Change status", keys: ["S"] },
              { label: "Set priority", keys: ["P"] },
            ],
          },
        ]}
      />
    </div>
  );
}
