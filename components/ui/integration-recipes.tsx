"use client";
/**
 * IntegrationRecipes: ready-made automations between two apps, shown as cards with a "from → to" pair of app tiles,
 * a plain-English title, a one-line description, a time-saved chip and a Use button, filtered by category pills.
 *
 * Use when: offering automation templates ("When a deal is won in HubSpot, create the invoice in QuickBooks"),
 * on an automation product's template gallery or on a consultant's "what we can connect" page.
 * For a plain list of connectable apps, use integration-grid instead.
 *
 * Usage:
 * ```tsx
 * <IntegrationRecipes
 *   recipes={[
 *     { id: "won-invoice", from: "HubSpot", to: "QuickBooks", category: "Finance",
 *       title: "Invoice every won deal", description: "Creates a draft invoice with the deal's line items.", saves: "2 h/week" },
 *   ]}
 *   onUse={(r) => console.log(r.id)}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Check, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type IntegrationRecipe = {
  id: string;
  /** The app the trigger comes from. */
  from: string;
  /** The app the action happens in. */
  to: string;
  title: string;
  description: string;
  category: string;
  /** Short time-saved label, like "2 h/week". */
  saves?: string;
  used?: boolean;
};

export type IntegrationRecipesProps = {
  recipes: IntegrationRecipe[];
  title?: string;
  /** Category pills; defaults to the categories in the data, in order. */
  categories?: string[];
  onUse?: (recipe: IntegrationRecipe) => void;
  className?: string;
};

const tints = [
  "bg-[#fde4e4] text-[#b42318]",
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#15803d]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#c2410c]",
  "bg-[#d8f1f4] text-[#0e7490]",
];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

function AppTile({ name }: { name: string }) {
  return (
    <span
      className={cn("flex size-9 items-center justify-center rounded-[10px] text-[11px] font-bold ring-2 ring-surface", tintFor(name))}
      title={name}
    >
      {initials(name)}
    </span>
  );
}

export function IntegrationRecipes({ recipes, title = "Automation recipes", categories, onUse, className }: IntegrationRecipesProps) {
  const cats = React.useMemo(
    () => ["All", ...(categories ?? Array.from(new Set(recipes.map((r) => r.category))))],
    [categories, recipes],
  );
  const [cat, setCat] = React.useState("All");
  const [used, setUsed] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(recipes.map((r) => [r.id, !!r.used])),
  );
  const visible = cat === "All" ? recipes : recipes.filter((r) => r.category === cat);

  return (
    <section className={cn("w-full max-w-4xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by category">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={cn(
                "rounded-pill px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                cat === c ? "bg-surface text-foreground shadow-ui ring-1 ring-border" : "text-muted hover:text-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </header>
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((r) => {
          const isUsed = !!used[r.id];
          return (
            <li key={r.id} className="flex flex-col rounded-ui border border-border bg-surface p-3.5 shadow-ui">
              <div className="flex items-center gap-1.5" aria-label={`From ${r.from} to ${r.to}`}>
                <AppTile name={r.from} />
                <ArrowRight className="size-3.5 text-muted" aria-hidden />
                <AppTile name={r.to} />
                {r.saves && (
                  <span className="ml-auto rounded-pill bg-success/12 px-2 py-0.5 text-[11px] font-medium text-success">
                    Saves {r.saves}
                  </span>
                )}
              </div>
              <h4 className="mt-3 text-[13.5px] leading-snug font-semibold">{r.title}</h4>
              <p className="mt-1 flex-1 text-[12.5px] leading-relaxed text-muted">{r.description}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">
                  {r.from} → {r.to}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setUsed((u) => ({ ...u, [r.id]: !isUsed }));
                    if (!isUsed) onUse?.(r);
                  }}
                  aria-pressed={isUsed}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-pill px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    isUsed ? "bg-success/12 text-success" : "bg-accent text-accent-foreground hover:opacity-90",
                  )}
                >
                  {isUsed ? <Check className="size-3" aria-hidden /> : <Plus className="size-3" aria-hidden />}
                  {isUsed ? "Added" : "Use recipe"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
