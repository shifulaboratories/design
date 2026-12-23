"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MorphingDialog } from "@/components/ui/morphing-dialog";

const moods = ["😞", "😐", "🙂", "😍"];
const names = ["Bad", "Okay", "Good", "Love it"];

export default function MorphingDialogDemo() {
  const [mood, setMood] = React.useState(3);
  return (
    <div className="relative flex h-[460px] w-full max-w-2xl flex-col items-center justify-center gap-7 overflow-hidden rounded-ui border border-border bg-surface p-6 text-center shadow-ui">
      <div>
        <p className="display text-4xl">Your site is live</p>
        <p className="mx-auto mt-3 max-w-xs text-sm text-muted">Visitors can see it now. We would love to hear how building it went.</p>
      </div>
      <div className="text-left">
        <MorphingDialog
          contained
          trigger={
            <>
              <MessageCircle aria-hidden /> Give feedback
            </>
          }
          title="How did it go?"
          description="Two taps is plenty. Words are a bonus."
        >
          {(close) => (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                close();
              }}
            >
              <div role="group" aria-label="Rating" className="grid grid-cols-4 gap-2">
                {moods.map((m, i) => (
                  <button
                    key={m}
                    type="button"
                    aria-label={names[i]}
                    aria-pressed={mood === i}
                    onClick={() => setMood(i)}
                    className="h-14 rounded-[calc(var(--radius)*0.8)] border border-border text-2xl transition-[background-color,scale] hover:bg-surface-2 active:scale-95 aria-pressed:border-foreground aria-pressed:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {m}
                  </button>
                ))}
              </div>
              <textarea
                aria-label="Anything to add?"
                placeholder="Anything to add?"
                rows={3}
                className="mt-3 w-full resize-none rounded-[calc(var(--radius)*0.8)] border border-border bg-background p-3 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
              <Button type="submit" className="mt-3 w-full">
                Send
              </Button>
            </form>
          )}
        </MorphingDialog>
      </div>
    </div>
  );
}
