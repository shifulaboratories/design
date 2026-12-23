"use client";
/**
 * WorkflowBuilder: a vertical, no-code automation editor. A trigger, then steps joined by
 * connectors with a "+" to insert a step from a menu (send email, update record, wait, branch,
 * notify, create task). Click a step to edit its name and settings in a side panel, toggle the
 * workflow on, and press Test run to watch each step light up. Has loading, empty and error states.
 *
 * Use when: an ops or CRM product lets people build their own automations, or a landing page
 * needs a believable, interactive picture of one.
 *
 * Usage:
 * ```tsx
 * <WorkflowBuilder
 *   name="New lead follow-up"
 *   defaultSteps={[
 *     { id: "t", kind: "trigger", title: "Form submitted", detail: "Website: Contact us" },
 *     { id: "a", kind: "record", title: "Create contact", detail: "CRM · Lifecycle: Lead" },
 *     { id: "b", kind: "email", title: "Send welcome email", detail: "Template: Intro" },
 *   ]}
 *   onChange={(steps) => save(steps)}
 * />
 * ```
 */
import * as React from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Database,
  GitBranch,
  ListTodo,
  LoaderCircle,
  Mail,
  Play,
  Plus,
  Trash2,
  Workflow,
  Zap,
  RotateCw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkflowStepKind = "trigger" | "email" | "record" | "delay" | "branch" | "notify" | "task";
export type WorkflowBuilderState = "ready" | "loading" | "empty" | "error";

export type WorkflowStep = {
  id: string;
  kind: WorkflowStepKind;
  title: string;
  /** One line of settings, like "Template: Intro" or "Wait 2 days". */
  detail?: string;
};

export type WorkflowBuilderProps = {
  name?: string;
  defaultSteps?: WorkflowStep[];
  defaultActive?: boolean;
  /** Trigger options offered in the empty state. */
  triggers?: { title: string; detail: string }[];
  state?: WorkflowBuilderState;
  error?: string;
  onRetry?: () => void;
  onChange?: (steps: WorkflowStep[]) => void;
  onActiveChange?: (active: boolean) => void;
  /** Delay per step during a test run, in ms. */
  testStepMs?: number;
  className?: string;
};

type Meta = { label: string; Icon: typeof Mail; tint: string; defaultTitle: string; defaultDetail: string };

const kinds: Record<WorkflowStepKind, Meta> = {
  trigger: { label: "Trigger", Icon: Zap, tint: "bg-warning/12 text-warning", defaultTitle: "When this happens", defaultDetail: "Pick an event" },
  email: { label: "Send email", Icon: Mail, tint: "bg-accent/12 text-accent", defaultTitle: "Send email", defaultDetail: "Template: Follow-up" },
  record: { label: "Update record", Icon: Database, tint: "bg-success/12 text-success", defaultTitle: "Update record", defaultDetail: "Set stage to Contacted" },
  delay: { label: "Wait", Icon: Clock, tint: "bg-foreground/8 text-foreground", defaultTitle: "Wait", defaultDetail: "2 days" },
  branch: { label: "If / else", Icon: GitBranch, tint: "bg-warning/12 text-warning", defaultTitle: "If replied", defaultDetail: "Otherwise continue" },
  notify: { label: "Notify team", Icon: Bell, tint: "bg-danger/10 text-danger", defaultTitle: "Notify team", defaultDetail: "Slack · #sales" },
  task: { label: "Create task", Icon: ListTodo, tint: "bg-accent/12 text-accent", defaultTitle: "Create task", defaultDetail: "Call within 24h" },
};

const insertable: WorkflowStepKind[] = ["email", "record", "delay", "branch", "notify", "task"];

const defaultTriggers = [
  { title: "Form submitted", detail: "A visitor fills in a website form" },
  { title: "Deal stage changed", detail: "A deal moves to a stage you pick" },
  { title: "Invoice paid", detail: "Payment received in your billing tool" },
  { title: "Every weekday at 9:00", detail: "Runs on a schedule" },
];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const NO_STEPS: WorkflowStep[] = [];

let uid = 0;
const nextId = () => `step-${Date.now().toString(36)}-${uid++}`;

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

function Connector({ onInsert, disabled }: { onInsert: (k: WorkflowStepKind) => void; disabled?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative flex h-10 flex-col items-center">
      <span aria-hidden className="h-full w-px bg-border" />
      <button
        type="button"
        disabled={disabled}
        aria-label="Add a step here"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "absolute top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-ui transition-[color,transform] duration-150 hover:scale-110 hover:text-accent disabled:pointer-events-none disabled:opacity-0 motion-reduce:transition-none motion-reduce:hover:scale-100",
          open && "text-accent",
          focus,
        )}
      >
        <Plus className="size-3.5" strokeWidth={2.5} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Step types"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          className="absolute top-[calc(50%+16px)] z-20 grid w-56 grid-cols-2 gap-1 rounded-ui border border-border bg-surface p-1.5 shadow-lg"
        >
          {insertable.map((k) => {
            const { Icon, label, tint } = kinds[k];
            return (
              <button
                key={k}
                type="button"
                role="menuitem"
                autoFocus={k === insertable[0]}
                onClick={() => {
                  onInsert(k);
                  setOpen(false);
                }}
                className={cn("flex items-center gap-2 rounded-[calc(var(--radius)*0.7)] px-2 py-1.5 text-left text-xs font-medium text-foreground hover:bg-surface-2", focus)}
              >
                <span className={cn("flex size-5 items-center justify-center rounded-md", tint)}>
                  <Icon className="size-3" strokeWidth={2.25} />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function WorkflowBuilder({
  name = "Untitled workflow",
  defaultSteps = NO_STEPS,
  defaultActive = false,
  triggers = defaultTriggers,
  state = "ready",
  error = "This workflow didn't load.",
  onRetry,
  onChange,
  onActiveChange,
  testStepMs = 550,
  className,
}: WorkflowBuilderProps) {
  const [steps, setSteps] = React.useState(() => (state === "empty" ? NO_STEPS : defaultSteps));
  const [selected, setSelected] = React.useState<string | null>(null);
  const [active, setActive] = React.useState(defaultActive);
  const [test, setTest] = React.useState<{ at: number; done: boolean } | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const formId = React.useId();

  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function commit(next: WorkflowStep[]) {
    setSteps(next);
    setTest(null);
    onChange?.(next);
  }

  function insert(at: number, kind: WorkflowStepKind) {
    const step = { id: nextId(), kind, title: kinds[kind].defaultTitle, detail: kinds[kind].defaultDetail };
    commit([...steps.slice(0, at), step, ...steps.slice(at)]);
    setSelected(step.id);
  }

  function runTest() {
    if (timer.current) clearTimeout(timer.current);
    const tick = (i: number) => {
      setTest({ at: i, done: i >= steps.length });
      if (i < steps.length) timer.current = setTimeout(() => tick(i + 1), testStepMs);
    };
    tick(0);
  }

  const wrap = cn("@container w-full rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);
  const card = "rounded-ui border border-border bg-surface shadow-ui";

  if (state === "loading") {
    return (
      <div className={wrap} aria-busy>
        <span className="sr-only">Loading workflow</span>
        <div className={cn(card, "flex flex-col items-center gap-0 p-6")}>
          <Bone className="mb-6 h-5 w-48 self-start" />
          {Array.from({ length: 4 }).map((_, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="h-8 w-px bg-border" />}
              <Bone className="h-14 w-full max-w-sm rounded-[calc(var(--radius)*0.7)]" />
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={wrap}>
        <div role="alert" className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
          <span className="flex size-11 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertTriangle className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">Workflow didn&apos;t load</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">{error}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2", focus)}
            >
              <RotateCw className="size-3.5" /> Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const sel = steps.find((s) => s.id === selected) ?? null;
  const running = test !== null && !test.done;
  const hasTrigger = steps.length > 0;

  return (
    <div className={wrap}>
      <div className={card}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.7)] bg-accent/12 text-accent">
              <Workflow className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-foreground">{name}</h3>
              <p className="text-xs text-muted">
                {steps.length} {steps.length === 1 ? "step" : "steps"} · {active ? "Live" : "Draft"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-muted">
              <button
                type="button"
                role="switch"
                aria-checked={active}
                aria-label="Active"
                disabled={!hasTrigger}
                onClick={() => {
                  setActive(!active);
                  onActiveChange?.(!active);
                }}
                className={cn(
                  "relative h-5 w-9 rounded-full transition-colors disabled:opacity-40",
                  active ? "bg-success" : "bg-foreground/15",
                  focus,
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform duration-150 motion-reduce:transition-none",
                    active && "translate-x-4",
                  )}
                />
              </button>
              <span aria-hidden>Active</span>
            </div>
            <button
              type="button"
              onClick={runTest}
              disabled={!hasTrigger || running}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-pill bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50",
                focus,
              )}
            >
              {running ? <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" /> : <Play className="size-3.5" />}
              {running ? "Testing…" : "Test run"}
            </button>
          </div>
        </header>

        <p className="sr-only" aria-live="polite">
          {test?.done ? `Test run passed, ${steps.length} steps.` : ""}
        </p>

        {!hasTrigger ? (
          <div className="flex flex-col items-center gap-4 px-5 py-10 text-center">
            <div>
              <p className="text-sm font-semibold text-foreground">Start with a trigger</p>
              <p className="mt-1 text-[13px] text-muted">Pick the event that should start this workflow.</p>
            </div>
            <div className="grid w-full max-w-md gap-1.5 @md:grid-cols-2">
              {triggers.map((t) => (
                <button
                  key={t.title}
                  type="button"
                  onClick={() => {
                    const step = { id: nextId(), kind: "trigger" as const, title: t.title, detail: t.detail };
                    commit([step]);
                    setSelected(step.id);
                  }}
                  className={cn(
                    "flex items-start gap-2.5 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface p-3 text-left transition-colors hover:border-accent/50 hover:bg-accent/5",
                    focus,
                  )}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-warning/12 text-warning">
                    <Zap className="size-3.5" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium text-foreground">{t.title}</span>
                    <span className="block text-xs text-muted">{t.detail}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] @2xl:grid-cols-[minmax(0,1fr)_16rem]">
            <ol
              className="flex flex-col items-center bg-[radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:16px_16px] px-4 py-6"
              aria-label="Workflow steps"
            >
              {steps.map((s, i) => {
                const { Icon, tint, label } = kinds[s.kind];
                const isSel = s.id === selected;
                const status = !test ? null : i < test.at || test.done ? "done" : i === test.at ? "running" : null;
                return (
                  <li key={s.id} className="flex w-full max-w-sm flex-col items-stretch">
                    {i > 0 && <Connector onInsert={(k) => insert(i, k)} disabled={running} />}
                    <button
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => setSelected(isSel ? null : s.id)}
                      className={cn(
                        "flex items-center gap-3 rounded-[calc(var(--radius)*0.7)] border bg-surface p-3 text-left shadow-ui transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none",
                        isSel ? "border-accent ring-2 ring-accent/20" : "border-border",
                        status === "running" && "border-accent",
                        focus,
                      )}
                    >
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", tint)}>
                        <Icon className="size-4" strokeWidth={2.25} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-medium text-muted">{s.kind === "trigger" ? "Trigger" : `${i}. ${label}`}</span>
                        <span className="block truncate text-[13px] font-medium text-foreground">{s.title}</span>
                        {s.detail && <span className="block truncate text-xs text-muted">{s.detail}</span>}
                      </span>
                      {status === "done" && (
                        <span className="flex size-5 items-center justify-center rounded-full bg-success/12 text-success" aria-label="Passed" role="img">
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                      )}
                      {status === "running" && <LoaderCircle aria-label="Running" className="size-4 animate-spin text-accent motion-reduce:animate-none" />}
                    </button>
                  </li>
                );
              })}
              <li className="flex w-full max-w-sm flex-col items-center">
                <Connector onInsert={(k) => insert(steps.length, k)} disabled={running} />
                <span className="rounded-pill bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">End</span>
              </li>
            </ol>

            <aside className="border-t border-border p-4 @2xl:border-t-0 @2xl:border-l" aria-label="Step settings">
              {sel ? (
                <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-foreground">{kinds[sel.kind].label}</p>
                    <button
                      type="button"
                      aria-label="Close settings"
                      onClick={() => setSelected(null)}
                      className={cn("rounded-md p-1 text-muted hover:bg-surface-2 hover:text-foreground", focus)}
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                  {(["title", "detail"] as const).map((field) => (
                    <div key={field} className="flex flex-col gap-1">
                      <label htmlFor={`${formId}-${field}`} className="text-[11px] font-medium text-muted">
                        {field === "title" ? "Name" : "Settings"}
                      </label>
                      <input
                        id={`${formId}-${field}`}
                        value={sel[field] ?? ""}
                        onChange={(e) => commit(steps.map((s) => (s.id === sel.id ? { ...s, [field]: e.target.value } : s)))}
                        className="rounded-[calc(var(--radius)*0.7)] border border-border bg-surface px-2.5 py-1.5 text-[13px] text-foreground transition-colors focus:border-accent focus:outline-none"
                      />
                    </div>
                  ))}
                  {sel.kind !== "trigger" && (
                    <button
                      type="button"
                      onClick={() => {
                        commit(steps.filter((s) => s.id !== sel.id));
                        setSelected(null);
                      }}
                      className={cn("mt-1 inline-flex items-center gap-1.5 self-start rounded-pill px-2 py-1 text-xs font-medium text-danger hover:bg-danger/10", focus)}
                    >
                      <Trash2 className="size-3.5" /> Delete step
                    </button>
                  )}
                </form>
              ) : (
                <div className="flex flex-col gap-1 text-center @2xl:text-left">
                  <p className="text-xs font-semibold text-foreground">{test?.done ? "Test run passed" : "Select a step"}</p>
                  <p className="text-xs text-muted">
                    {test?.done
                      ? `All ${steps.length} steps ran with sample data.`
                      : "Click a step to rename or configure it, or use + to add one between steps."}
                  </p>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
