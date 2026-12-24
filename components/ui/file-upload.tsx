"use client";
/**
 * FileUpload: a drop zone with a browse button, type, size and count checks, and a file list that
 * shows each file as ready, uploading (with progress), done or failed, with retry and remove.
 * Pass `upload` to send files as they are added; without it the files are just collected.
 *
 * Use when: a form needs attachments: a brief, a logo, an invoice, a CSV import, or photos.
 *
 * Usage:
 * ```tsx
 * <FileUpload
 *   label="Attach a brief"
 *   accept=".pdf,.docx,image/*"
 *   maxSize={10 * 1024 * 1024}
 *   maxFiles={3}
 *   upload={async (file, onProgress) => { await putToStorage(file, onProgress); }}
 *   onFilesChange={(files) => setFiles(files)}
 * />
 * ```
 */
import * as React from "react";
import { AlertCircle, CheckCircle2, FileText, ImageIcon, LoaderCircle, RotateCw, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type UploadStatus = "ready" | "uploading" | "done" | "error";

export type UploadItem = {
  id: string;
  name: string;
  size: number;
  type: string;
  status: UploadStatus;
  /** 0–100 while uploading. */
  progress?: number;
  error?: string;
  file?: File;
};

export type FileUploadProps = {
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Same format as the input's accept: ".pdf,.png,image/*". */
  accept?: string;
  /** Bytes. */
  maxSize?: number;
  maxFiles?: number;
  multiple?: boolean;
  /** Uploads one file and reports progress 0–100. Throw to mark it failed. */
  upload?: (file: File, onProgress: (percent: number) => void) => Promise<void>;
  /** Called with the accepted files whenever the list changes. */
  onFilesChange?: (files: File[]) => void;
  /** Items to show at first, e.g. files already on the server. */
  defaultItems?: UploadItem[];
  /** Error from the form, like "Add at least one file". */
  error?: React.ReactNode;
  disabled?: boolean;
  className?: string;
};

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`;
}

function accepts(file: { name: string; type: string }, accept?: string) {
  if (!accept) return true;
  return accept.split(",").some((rule) => {
    const r = rule.trim().toLowerCase();
    if (!r) return false;
    if (r.startsWith(".")) return file.name.toLowerCase().endsWith(r);
    if (r.endsWith("/*")) return file.type.toLowerCase().startsWith(r.slice(0, -1));
    return file.type.toLowerCase() === r;
  });
}

const describeAccept = (accept?: string) =>
  accept
    ?.split(",")
    .map((r) => r.trim().replace(/^\./, "").replace("/*", "").toUpperCase())
    .join(", ");

export function FileUpload({
  label = "Attachments",
  description,
  accept,
  maxSize,
  maxFiles,
  multiple = true,
  upload,
  onFilesChange,
  defaultItems = [],
  error,
  disabled,
  className,
}: FileUploadProps) {
  const [items, setItems] = React.useState<UploadItem[]>(defaultItems);
  const [dragging, setDragging] = React.useState(false);
  const [announce, setAnnounce] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const auto = React.useId();
  const hintId = `${auto}-hint`;
  const errId = `${auto}-err`;

  const patch = React.useCallback((id: string, p: Partial<UploadItem>) => {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...p } : i)));
  }, []);

  React.useEffect(() => {
    onFilesChange?.(items.filter((i) => i.file && i.status !== "error").map((i) => i.file!));
    // Only when the set of files changes, not on every progress tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((i) => `${i.id}:${i.status === "error"}`).join()]);

  async function send(item: UploadItem) {
    if (!upload || !item.file) return;
    patch(item.id, { status: "uploading", progress: 0, error: undefined });
    try {
      await upload(item.file, (p) => patch(item.id, { progress: Math.max(0, Math.min(100, Math.round(p))) }));
      patch(item.id, { status: "done", progress: 100 });
      setAnnounce(`${item.name} uploaded`);
    } catch (e) {
      const msg = e instanceof Error && e.message ? e.message : "Upload failed";
      patch(item.id, { status: "error", error: msg });
      setAnnounce(`${item.name}: ${msg}`);
    }
  }

  function add(files: FileList | File[]) {
    if (disabled) return;
    const list = [...files];
    const current = items.filter((i) => i.status !== "error" || i.file).length;
    const room = maxFiles !== undefined ? Math.max(0, maxFiles - current) : Infinity;
    const next: UploadItem[] = list.map((file, n) => {
      const base = { id: `${Date.now()}-${n}-${file.name}`, name: file.name, size: file.size, type: file.type, file };
      if (!accepts(file, accept)) return { ...base, status: "error", error: `Not an accepted type (${describeAccept(accept)})`, file: undefined };
      if (maxSize !== undefined && file.size > maxSize) return { ...base, status: "error", error: `Larger than ${formatBytes(maxSize)}`, file: undefined };
      if (n >= room) return { ...base, status: "error", error: `Only ${maxFiles} file${maxFiles === 1 ? "" : "s"} allowed`, file: undefined };
      return { ...base, status: "ready" };
    });
    setItems((s) => (multiple ? [...s, ...next] : next.slice(0, 1)));
    const ok = next.filter((i) => i.status === "ready");
    const bad = next.length - ok.length;
    setAnnounce(`${ok.length} file${ok.length === 1 ? "" : "s"} added${bad ? `, ${bad} rejected` : ""}`);
    ok.forEach(send);
  }

  const hint = [
    accept && describeAccept(accept),
    maxSize !== undefined && `up to ${formatBytes(maxSize)}`,
    maxFiles !== undefined && maxFiles > 1 && `${maxFiles} files max`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div>
        <p className="text-[13px] font-medium text-foreground" id={`${auto}-label`}>
          {label}
        </p>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      <label
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) add(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-[calc(var(--radius)*0.8)] border border-dashed px-4 py-6 text-center transition-colors",
          "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
          disabled ? "cursor-not-allowed bg-surface-2" : "cursor-pointer bg-surface hover:border-foreground/35 hover:bg-surface-2/60",
          dragging ? "border-accent bg-accent/5" : error ? "border-danger" : "border-foreground/20",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-labelledby={`${auto}-label ${auto}-cta`}
          aria-describedby={[hint && hintId, error && errId].filter(Boolean).join(" ") || undefined}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            if (e.target.files?.length) add(e.target.files);
            e.target.value = "";
          }}
        />
        <span aria-hidden className={cn("flex size-10 items-center justify-center rounded-full", dragging ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted")}>
          <UploadCloud className="size-5" />
        </span>
        <span id={`${auto}-cta`} className="text-sm text-foreground">
          {dragging ? (
            "Drop to add"
          ) : (
            <>
              <span className="font-semibold underline underline-offset-2">Choose {multiple ? "files" : "a file"}</span> or drag {multiple ? "them" : "it"} here
            </>
          )}
        </span>
        {hint && (
          <span id={hintId} className="text-xs text-muted">
            {hint}
          </span>
        )}
      </label>

      {error && (
        <p id={errId} className="flex items-start gap-1.5 text-xs text-danger">
          <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {items.length > 0 && (
        <ul aria-label="Files" className="flex flex-col gap-1.5">
          {items.map((item) => {
            const Icon = item.type.startsWith("image/") ? ImageIcon : FileText;
            const failed = item.status === "error";
            return (
              <li
                key={item.id}
                className={cn(
                  "flex items-center gap-3 rounded-[calc(var(--radius)*0.7)] border bg-surface px-3 py-2.5",
                  failed ? "border-danger/40" : "border-border",
                )}
              >
                <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)]", failed ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}>
                  <Icon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="min-w-[min(100%,9rem)] flex-1 truncate text-[13px] font-medium text-foreground">{item.name}</span>
                    <span className="shrink-0 text-xs text-muted tabular-nums">{formatBytes(item.size)}</span>
                  </div>
                  {item.status === "uploading" ? (
                    <div className="flex items-center gap-2">
                      <div
                        role="progressbar"
                        aria-label={`Uploading ${item.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={item.progress ?? 0}
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
                      >
                        <div className="h-full rounded-full bg-accent transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${item.progress ?? 0}%` }} />
                      </div>
                      <span className="w-8 text-right text-xs text-muted tabular-nums">{item.progress ?? 0}%</span>
                    </div>
                  ) : (
                    <span className={cn("flex items-center gap-1 text-xs", failed ? "text-danger" : item.status === "done" ? "text-success" : "text-muted")}>
                      {failed && <AlertCircle aria-hidden className="size-3.5" />}
                      {item.status === "done" && <CheckCircle2 aria-hidden className="size-3.5" />}
                      {failed ? item.error : item.status === "done" ? "Uploaded" : "Ready to send"}
                    </span>
                  )}
                </div>
                {item.status === "uploading" && <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin text-muted motion-reduce:animate-none" />}
                {failed && item.file && upload && (
                  <button
                    type="button"
                    aria-label={`Retry ${item.name}`}
                    onClick={() => send(item)}
                    className="flex size-7 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <RotateCw className="size-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  disabled={disabled}
                  onClick={() => {
                    setItems((s) => s.filter((i) => i.id !== item.id));
                    setAnnounce(`${item.name} removed`);
                    inputRef.current?.focus();
                  }}
                  className="flex size-7 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <span className="sr-only" aria-live="polite">
        {announce}
      </span>
    </div>
  );
}
