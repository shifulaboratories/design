"use client";

import * as React from "react";
import { ArrowUp, AtSign, ChevronDown, Mic, Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** A chat composer with attached sources, a model picker and a send button. */
export function PromptComposer({
  placeholder = "Ask anything, @ to add a source",
  sources: initialSources = [],
  models = ["Fast", "Balanced", "Deep"],
  onSubmit,
  className,
}: {
  placeholder?: string;
  sources?: string[];
  models?: string[];
  onSubmit?: (prompt: { text: string; sources: string[]; model: string }) => void;
  className?: string;
}) {
  const [text, setText] = React.useState("");
  const [sources, setSources] = React.useState(initialSources);
  const [model, setModel] = React.useState(models[0]);
  const ref = React.useRef<HTMLTextAreaElement>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  function submit() {
    if (!text.trim()) return;
    onSubmit?.({ text: text.trim(), sources, model });
    setText("");
  }

  const iconButton =
    "flex size-8 items-center justify-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={cn(
        "w-full max-w-xl rounded-[calc(var(--radius)+4px)] bg-surface p-2 shadow-ui transition-shadow focus-within:ring-2 focus-within:ring-accent/25",
        className,
      )}
    >
      {sources.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1.5 pt-1 pb-1">
          {sources.map((s) => (
            <span key={s} className="inline-flex h-6 items-center gap-1 rounded-pill bg-surface-2 pr-1 pl-2 text-[11px] font-medium">
              <AtSign className="size-3 text-accent" aria-hidden />
              {s}
              <button
                type="button"
                aria-label={`Remove ${s}`}
                onClick={() => setSources((prev) => prev.filter((x) => x !== s))}
                className="flex size-4 items-center justify-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <X className="size-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <textarea
        ref={ref}
        rows={1}
        value={text}
        placeholder={placeholder}
        aria-label="Prompt"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        className="block w-full resize-none bg-transparent px-2.5 py-2 text-sm leading-6 outline-none placeholder:text-muted"
      />
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Attach files" className={iconButton}>
          <Paperclip className="size-4" />
        </button>
        <button type="button" aria-label="Add a source" className={iconButton}>
          <AtSign className="size-4" />
        </button>
        <label className="relative ml-1 inline-flex h-8 items-center gap-1 rounded-control px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          <span className="sr-only">Model</span>
          {model}
          <ChevronDown className="size-3" aria-hidden />
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {models.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" aria-label="Dictate" className={iconButton}>
            <Mic className="size-4" />
          </button>
          <button
            type="submit"
            aria-label="Send"
            disabled={!text.trim()}
            className="flex size-8 items-center justify-center rounded-control bg-primary text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-90 disabled:bg-surface-2 disabled:text-muted"
          >
            <ArrowUp className="size-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </form>
  );
}
