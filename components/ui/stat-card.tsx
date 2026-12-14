import * as React from "react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

type Tone = "accent" | "primary" | "success" | "warning" | "danger";

const valueTone: Record<Tone, string> = {
  accent: "text-foreground",
  primary: "text-foreground",
  success: "text-foreground",
  warning: "text-warning",
  danger: "text-danger",
};

export function StatCard({
  label,
  value,
  unit,
  progress,
  tone = "accent",
  segments,
  footer,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  progress?: number;
  tone?: Tone;
  segments?: number;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}>
      <p className="label text-muted">{label}</p>
      <p className={cn("display text-3xl tabular-nums", valueTone[tone])}>
        {value}
        {unit && <span className="ml-1.5 text-sm font-normal tracking-normal text-muted">{unit}</span>}
      </p>
      {progress !== undefined && <Progress value={progress} tone={tone} segments={segments} label={label} />}
      {footer && <div className="text-xs text-muted">{footer}</div>}
    </div>
  );
}
