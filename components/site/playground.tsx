"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/themes";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatCard } from "@/components/ui/stat-card";
import { Switch } from "@/components/ui/switch";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";
import { TileButton } from "@/components/ui/tile-button";
import { CopyButton } from "./copy-button";
import { ThemeScope } from "./preview-theme";

/**
 * Props playground: controls on the left, the live component and its JSX on
 * the right. Each config declares its controls, how to render the values and
 * how to print them as code. Add a component by adding a config here and its
 * name to registry/playground-names.ts.
 */

type Control =
  | { kind: "select"; key: string; label: string; options: string[] }
  | { kind: "text"; key: string; label: string }
  | { kind: "number"; key: string; label: string; min: number; max: number; step?: number }
  | { kind: "boolean"; key: string; label: string };

type Values = Record<string, string | number | boolean>;

type Config = {
  importLine: string;
  controls: Control[];
  defaults: Values;
  render: (v: Values) => React.ReactNode;
  code: (v: Values) => string;
};

const TONES = ["neutral", "accent", "success", "warning", "danger"];
const BAR_TONES = ["accent", "primary", "success", "warning", "danger"];

const s = (v: unknown) => String(v);
const n = (v: unknown) => Number(v);
const b = (v: unknown) => Boolean(v);

/** Prints a JSX tag, leaving out props that equal their default. */
function jsx(tag: string, props: [string, unknown, unknown?][], children?: string) {
  const attrs = props
    .filter(([, value, def]) => value !== def && value !== "" && value !== undefined)
    .map(([key, value]) =>
      value === true ? key : typeof value === "string" ? `${key}=${JSON.stringify(value)}` : `${key}={${JSON.stringify(value)}}`,
    );
  const open = attrs.length > 2 ? `<${tag}\n  ${attrs.join("\n  ")}\n` : `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}`;
  if (children === undefined) return `${open}${attrs.length > 2 ? "" : " "}/>`;
  return `${open}>${attrs.length > 2 ? "\n  " : ""}${children}${attrs.length > 2 ? "\n" : ""}</${tag}>`;
}

const configs: Record<string, Config> = {
  button: {
    importLine: 'import { Button } from "@/components/ui/button";',
    controls: [
      { kind: "select", key: "variant", label: "Variant", options: ["primary", "accent", "outline", "ghost"] },
      { kind: "select", key: "size", label: "Size", options: ["sm", "md", "lg"] },
      { kind: "text", key: "label", label: "Label" },
      { kind: "boolean", key: "icon", label: "Arrow icon" },
      { kind: "boolean", key: "disabled", label: "Disabled" },
    ],
    defaults: { variant: "primary", size: "md", label: "Get in touch", icon: true, disabled: false },
    render: (v) => (
      <Button variant={s(v.variant) as "primary"} size={s(v.size) as "md"} disabled={b(v.disabled)}>
        {s(v.label)}
        {b(v.icon) && <ArrowRight className="size-3.5" />}
      </Button>
    ),
    code: (v) =>
      jsx(
        "Button",
        [
          ["variant", v.variant, "primary"],
          ["size", v.size, "md"],
          ["disabled", v.disabled, false],
        ],
        `${s(v.label)}${b(v.icon) ? ' <ArrowRight className="size-3.5" />' : ""}`,
      ),
  },
  badge: {
    importLine: 'import { Badge } from "@/components/ui/badge";',
    controls: [
      { kind: "select", key: "tone", label: "Tone", options: TONES },
      { kind: "boolean", key: "dot", label: "Dot" },
      { kind: "text", key: "label", label: "Label" },
    ],
    defaults: { tone: "success", dot: true, label: "Live" },
    render: (v) => (
      <Badge tone={s(v.tone) as "neutral"} dot={b(v.dot)}>
        {s(v.label)}
      </Badge>
    ),
    code: (v) => jsx("Badge", [["tone", v.tone, "neutral"], ["dot", v.dot, false]], s(v.label)),
  },
  progress: {
    importLine: 'import { Progress } from "@/components/ui/progress";',
    controls: [
      { kind: "number", key: "value", label: "Value", min: 0, max: 100 },
      { kind: "select", key: "tone", label: "Tone", options: BAR_TONES },
      { kind: "number", key: "segments", label: "Segments (0 = smooth)", min: 0, max: 16 },
    ],
    defaults: { value: 64, tone: "accent", segments: 0 },
    render: (v) => (
      <div className="w-72">
        <Progress value={n(v.value)} tone={s(v.tone) as "accent"} segments={n(v.segments) || undefined} />
      </div>
    ),
    code: (v) =>
      jsx("Progress", [
        ["value", n(v.value)],
        ["tone", v.tone, "accent"],
        ["segments", n(v.segments) || undefined],
      ]),
  },
  switch: {
    importLine: 'import { Switch } from "@/components/ui/switch";',
    controls: [
      { kind: "text", key: "label", label: "Accessible label" },
      { kind: "boolean", key: "defaultChecked", label: "On by default" },
    ],
    defaults: { label: "Weekly digest", defaultChecked: true },
    render: (v) => (
      <div className="flex items-center gap-3">
        <span className="text-sm">{s(v.label)}</span>
        <Switch key={s(v.defaultChecked)} defaultChecked={b(v.defaultChecked)} label={s(v.label)} />
      </div>
    ),
    code: (v) => jsx("Switch", [["defaultChecked", v.defaultChecked, false], ["label", v.label]]),
  },
  avatar: {
    importLine: 'import { Avatar } from "@/components/ui/avatar";',
    controls: [
      { kind: "text", key: "name", label: "Name" },
      { kind: "number", key: "size", label: "Size (px)", min: 20, max: 72, step: 4 },
    ],
    defaults: { name: "Rosa Romero", size: 40 },
    render: (v) => <Avatar name={s(v.name) || "?"} size={n(v.size)} />,
    code: (v) => jsx("Avatar", [["name", v.name], ["size", n(v.size), 32]]),
  },
  input: {
    importLine: 'import { Field, Input } from "@/components/ui/input";',
    controls: [
      { kind: "text", key: "label", label: "Label" },
      { kind: "text", key: "hint", label: "Hint" },
      { kind: "text", key: "placeholder", label: "Placeholder" },
      { kind: "select", key: "type", label: "Type", options: ["text", "email", "password", "number", "search"] },
    ],
    defaults: { label: "Work email", hint: "We reply within a day.", placeholder: "you@company.com", type: "email" },
    render: (v) => (
      <Field label={s(v.label)} hint={s(v.hint) || undefined} className="w-72">
        <Input type={s(v.type)} placeholder={s(v.placeholder)} />
      </Field>
    ),
    code: (v) =>
      `${jsx("Field", [["label", v.label], ["hint", v.hint]], "\n  " + jsx("Input", [["type", v.type, "text"], ["placeholder", v.placeholder]]) + "\n")}`,
  },
  "segmented-control": {
    importLine: 'import { SegmentedControl } from "@/components/ui/segmented-control";',
    controls: [
      { kind: "text", key: "options", label: "Options (comma separated)" },
      { kind: "number", key: "selected", label: "Selected index", min: 0, max: 5 },
    ],
    defaults: { options: "Week, Month, Year", selected: 1 },
    render: (v) => {
      const opts = splitOptions(v.options);
      if (!opts.length) return <p className="text-sm text-muted">Add at least one option.</p>;
      const def = opts[Math.min(n(v.selected), opts.length - 1)].value;
      return <SegmentedControl key={`${s(v.options)}-${def}`} options={opts} defaultValue={def} />;
    },
    code: (v) => {
      const opts = splitOptions(v.options);
      const def = opts[Math.min(n(v.selected), opts.length - 1)]?.value;
      return `<SegmentedControl\n  defaultValue=${JSON.stringify(def ?? "")}\n  options={[\n${opts
        .map((o) => `    { value: ${JSON.stringify(o.value)}, label: ${JSON.stringify(o.label)} },`)
        .join("\n")}\n  ]}\n/>`;
    },
  },
  "tile-button": {
    importLine: 'import { TileButton } from "@/components/ui/tile-button";',
    controls: [
      { kind: "select", key: "size", label: "Size", options: ["sm", "md", "lg"] },
      { kind: "text", key: "label", label: "Label" },
    ],
    defaults: { size: "md", label: "Book a demo" },
    render: (v) => <TileButton size={s(v.size) as "md"}>{s(v.label)}</TileButton>,
    code: (v) => jsx("TileButton", [["size", v.size, "md"]], s(v.label)),
  },
  "stat-card": {
    importLine: 'import { StatCard } from "@/components/ui/stat-card";',
    controls: [
      { kind: "text", key: "label", label: "Label" },
      { kind: "text", key: "value", label: "Value" },
      { kind: "text", key: "unit", label: "Unit" },
      { kind: "select", key: "tone", label: "Tone", options: BAR_TONES },
      { kind: "number", key: "progress", label: "Progress", min: 0, max: 100 },
      { kind: "number", key: "segments", label: "Segments (0 = smooth)", min: 0, max: 16 },
      { kind: "text", key: "footer", label: "Footer" },
    ],
    defaults: { label: "Revenue waiting", value: "$184,300", unit: "", tone: "accent", progress: 72, segments: 10, footer: "42 open deals" },
    render: (v) => (
      <StatCard
        className="w-80"
        label={s(v.label)}
        value={s(v.value)}
        unit={s(v.unit) || undefined}
        tone={s(v.tone) as "accent"}
        progress={n(v.progress)}
        segments={n(v.segments) || undefined}
        footer={s(v.footer) || undefined}
      />
    ),
    code: (v) =>
      jsx("StatCard", [
        ["label", v.label],
        ["value", v.value],
        ["unit", v.unit],
        ["tone", v.tone, "accent"],
        ["progress", n(v.progress)],
        ["segments", n(v.segments) || undefined],
        ["footer", v.footer],
      ]),
  },
  "thinking-indicator": {
    importLine: 'import { ThinkingIndicator } from "@/components/ui/thinking-indicator";',
    controls: [
      { kind: "text", key: "label", label: "Label" },
      { kind: "select", key: "variant", label: "Variant", options: ["grid", "dots"] },
      { kind: "boolean", key: "showTime", label: "Show elapsed time" },
      { kind: "boolean", key: "running", label: "Running" },
    ],
    defaults: { label: "Thinking", variant: "grid", showTime: true, running: true },
    render: (v) => (
      <ThinkingIndicator label={s(v.label)} variant={s(v.variant) as "grid"} showTime={b(v.showTime)} running={b(v.running)} />
    ),
    code: (v) =>
      jsx("ThinkingIndicator", [
        ["label", v.label, "Thinking"],
        ["variant", v.variant, "grid"],
        ["showTime", v.showTime, true],
        ["running", v.running, true],
      ]),
  },
};

function splitOptions(raw: unknown) {
  return [...new Set(s(raw).split(",").map((o) => o.trim()).filter(Boolean))]
    .slice(0, 6)
    .map((label) => ({ value: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label }));
}

export function Playground({ name, theme }: { name: string; theme: Theme }) {
  const config = configs[name];
  const [values, setValues] = React.useState<Values>(() => config?.defaults ?? {});
  if (!config) return <p className="p-8 text-sm text-muted">No playground for this component yet.</p>;
  const code = `${config.importLine}\n\n${config.code(values)}`;
  const set = (key: string, value: string | number | boolean) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <div className="grid lg:grid-cols-[280px_1fr]">
      <form
        className="flex flex-col gap-4 border-b border-border p-5 lg:border-r lg:border-b-0"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Props"
      >
        <div className="flex items-center justify-between">
          <p className="label text-muted">Props</p>
          <button
            type="button"
            onClick={() => setValues(config.defaults)}
            className="label text-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            Reset
          </button>
        </div>
        {config.controls.map((c) => (
          <ControlField key={c.key} control={c} value={values[c.key]} onChange={(v) => set(c.key, v)} />
        ))}
      </form>
      <div className="flex min-w-0 flex-col">
        <ThemeScope theme={theme} className="flex min-h-[280px] items-center justify-center p-8">
          {config.render(values)}
        </ThemeScope>
        <div className="relative border-t border-border bg-[#101010]">
          <CopyButton label="Copy" value={code} className="absolute top-3 right-3 bg-[#101010]" />
          <pre className="max-h-[320px] overflow-auto p-5 pr-28 font-mono text-xs leading-relaxed text-[#e6e1d8]">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

function ControlField({
  control,
  value,
  onChange,
}: {
  control: Control;
  value: string | number | boolean | undefined;
  onChange: (v: string | number | boolean) => void;
}) {
  const id = `pg-${control.key}`;
  const field = "h-9 w-full border border-border bg-background px-2.5 text-sm text-foreground focus-visible:outline focus-visible:outline-accent";
  if (control.kind === "boolean") {
    return (
      <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-3 text-sm">
        {control.label}
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="size-4 accent-[var(--accent)]"
        />
      </label>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex justify-between text-xs text-muted">
        {control.label}
        {control.kind === "number" && <span className="font-mono text-foreground">{String(value)}</span>}
      </label>
      {control.kind === "select" ? (
        <select id={id} value={String(value)} onChange={(e) => onChange(e.target.value)} className={field}>
          {control.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : control.kind === "number" ? (
        <input
          id={id}
          type="range"
          min={control.min}
          max={control.max}
          step={control.step ?? 1}
          value={Number(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          className={cn("w-full accent-[var(--accent)]")}
        />
      ) : (
        <input id={id} type="text" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={field} />
      )}
    </div>
  );
}
