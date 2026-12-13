import * as React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type Confidence = "low" | "medium" | "high";

const levels: Record<Confidence, { bars: number; label: string; tone: string }> = {
  low: { bars: 1, label: "Low confidence", tone: "bg-warning" },
  medium: { bars: 3, label: "Medium confidence", tone: "bg-accent" },
  high: { bars: 5, label: "High confidence", tone: "bg-success" },
};

/** An agent's suggestion with a confidence meter, alternatives and actions. */
export function RecommendationCard({
  question,
  suggestion,
  confidence = "high",
  alternatives = [],
  actions,
  className,
}: {
  question: string;
  suggestion: React.ReactNode;
  confidence?: Confidence;
  alternatives?: { label: string; note?: string }[];
  /** Buttons for the footer, like Accept and Not now. */
  actions?: React.ReactNode;
  className?: string;
}) {
  const level = levels[confidence];
  return (
    <div className={cn("w-full max-w-md rounded-ui bg-surface text-[13px] shadow-ui", className)}>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Sparkles className="size-3.5 text-accent" aria-hidden />
          Suggestion
        </div>
        <p className="text-[15px] font-semibold tracking-tight">{question}</p>
        <p className="leading-relaxed text-muted">{suggestion}</p>
      </div>
      {alternatives.length > 0 && (
        <div className="mx-4 flex flex-col gap-1 border-t border-border py-3">
          <p className="mb-1 text-xs text-muted">Other options</p>
          {alternatives.map((a) => (
            <div key={a.label} className="flex items-center justify-between gap-3">
              <span>{a.label}</span>
              {a.note && <span className="rounded-pill bg-surface-2 px-2 py-px text-[11px] text-muted">{a.note}</span>}
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3 rounded-b-ui bg-surface-2/60 px-4 py-3">
        <div className="flex items-center gap-2" role="meter" aria-valuemin={0} aria-valuemax={5} aria-valuenow={level.bars} aria-label={level.label}>
          <span className="flex items-end gap-[2px]" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={cn("w-[3px] rounded-full", i < level.bars ? level.tone : "bg-border")}
                style={{ height: 6 + i * 2 }}
              />
            ))}
          </span>
          <span className="text-xs text-muted">{level.label}</span>
        </div>
        {actions && <div className="ml-auto flex items-center gap-1.5">{actions}</div>}
      </div>
    </div>
  );
}
