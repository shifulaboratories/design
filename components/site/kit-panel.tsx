"use client";

import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { NOTE_MAX } from "@/lib/kit";
import { FavoriteButton, useKit } from "./kit";

/** Favourite toggle and a private note for one component. Agents connected to your kit read the note. */
export function KitPanel({ name, title }: { name: string; title: string }) {
  const { kit, ready, setNote, isFavorite } = useKit();
  const saved = kit.notes[name] ?? "";
  const [draft, setDraft] = React.useState(saved);
  const [editing, setEditing] = React.useState(false);
  if (!editing && draft !== saved) setDraft(saved);

  return (
    <div className="mt-8 grid gap-px border border-border bg-border md:grid-cols-[auto_1fr]">
      <div className="flex items-center gap-3 bg-background p-5">
        <FavoriteButton name={name} label={title} className="size-10" />
        <div>
          <p className="text-sm">{ready && isFavorite(name) ? "In your kit" : "Add to your kit"}</p>
          <p className="text-xs text-muted">
            Agents on <Link href="/kit" className="underline decoration-border underline-offset-4 hover:text-accent">your kit</Link> pick it first.
          </p>
        </div>
      </div>
      <label className="flex flex-col gap-2 bg-background p-5">
        <span className="label flex justify-between text-muted">
          <span>Your note for agents</span>
          <span>{draft.length ? `${draft.length}/${NOTE_MAX}` : "Private to your kit"}</span>
        </span>
        <textarea
          value={draft}
          maxLength={NOTE_MAX}
          rows={2}
          placeholder={`e.g. "Use the floating variant" or "Only on the pricing page"`}
          onFocus={() => setEditing(true)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setEditing(false);
            if (draft !== saved) setNote(name, draft);
          }}
          className="w-full resize-y border border-border bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-foreground"
        />
      </label>
    </div>
  );
}
