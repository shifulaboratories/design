/**
 * The workflow ROI maths behind /tools/roi-calculator. Pure, so it is tested and
 * the page is just inputs and outputs.
 */

export type RoiTask = {
  id: string;
  name: string;
  /** How many times the task happens each week, across the team. */
  perWeek: number;
  /** Minutes a person spends on it each time. */
  minutes: number;
  /** Share of that time a tool could take over, 0 to 100. */
  automatable: number;
};

export type RoiInputs = {
  tasks: RoiTask[];
  /** Loaded cost of an hour of staff time. */
  hourlyCost: number;
  /** Working weeks a year. */
  weeksPerYear: number;
  /** Optional one-off cost to build the automation, for the payback figure. */
  buildCost?: number;
  /** Optional monthly running cost of the tools (subscriptions, hosting). */
  monthlyToolCost?: number;
};

export type RoiTaskResult = RoiTask & { hoursPerWeek: number; savedHoursPerWeek: number };

export type RoiResult = {
  tasks: RoiTaskResult[];
  hoursPerWeek: number;
  savedHoursPerWeek: number;
  savedHoursPerYear: number;
  /** Staff time saved, in money, per year, before tool costs. */
  grossSavingPerYear: number;
  /** After the yearly tool cost. */
  netSavingPerYear: number;
  /** Months for the net saving to pay back the build cost. Null when there is no build cost or no net saving. */
  paybackMonths: number | null;
  /** Working days a year given back (8 hour days). */
  daysPerYear: number;
};

const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo);

export function computeRoi(input: RoiInputs): RoiResult {
  const weeks = clamp(input.weeksPerYear, 1, 52);
  const rate = clamp(input.hourlyCost, 0, 10_000);
  const tasks = input.tasks.map((t) => {
    const hoursPerWeek = (clamp(t.perWeek, 0, 100_000) * clamp(t.minutes, 0, 10_000)) / 60;
    return { ...t, hoursPerWeek, savedHoursPerWeek: hoursPerWeek * (clamp(t.automatable, 0, 100) / 100) };
  });
  const hoursPerWeek = tasks.reduce((s, t) => s + t.hoursPerWeek, 0);
  const savedHoursPerWeek = tasks.reduce((s, t) => s + t.savedHoursPerWeek, 0);
  const savedHoursPerYear = savedHoursPerWeek * weeks;
  const grossSavingPerYear = savedHoursPerYear * rate;
  const netSavingPerYear = grossSavingPerYear - clamp(input.monthlyToolCost ?? 0, 0, 1e9) * 12;
  const build = clamp(input.buildCost ?? 0, 0, 1e9);
  const paybackMonths = build > 0 && netSavingPerYear > 0 ? build / (netSavingPerYear / 12) : null;
  return {
    tasks,
    hoursPerWeek,
    savedHoursPerWeek,
    savedHoursPerYear,
    grossSavingPerYear,
    netSavingPerYear,
    paybackMonths,
    daysPerYear: savedHoursPerYear / 8,
  };
}

/** Starting rows, so the page shows a believable answer before anyone types. */
export const SAMPLE_TASKS: RoiTask[] = [
  { id: "t1", name: "Copy web leads into the CRM", perWeek: 40, minutes: 6, automatable: 90 },
  { id: "t2", name: "Chase unpaid invoices", perWeek: 15, minutes: 10, automatable: 70 },
  { id: "t3", name: "Build the weekly report", perWeek: 1, minutes: 120, automatable: 80 },
];

/** A plain-text summary someone can paste into an email or a call note. */
export function roiSummary(input: RoiInputs, r: RoiResult, money: (n: number) => string): string {
  const lines = [
    "Workflow ROI estimate (design.shifulab.com/tools/roi-calculator)",
    "",
    ...r.tasks.map(
      (t) => `- ${t.name || "Untitled task"}: ${t.perWeek}x a week, ${t.minutes} min each, ${t.automatable}% automatable → ${t.savedHoursPerWeek.toFixed(1)} h/week saved`,
    ),
    "",
    `Hours saved: ${r.savedHoursPerWeek.toFixed(1)} a week, ${Math.round(r.savedHoursPerYear)} a year (${Math.round(r.daysPerYear)} working days)`,
    `At ${money(input.hourlyCost)}/hour: ${money(r.grossSavingPerYear)} a year`,
  ];
  if (input.monthlyToolCost) lines.push(`After tools at ${money(input.monthlyToolCost)}/month: ${money(r.netSavingPerYear)} a year`);
  if (r.paybackMonths !== null) lines.push(`Pays back a ${money(input.buildCost ?? 0)} build in ${r.paybackMonths.toFixed(1)} months`);
  return lines.join("\n");
}
