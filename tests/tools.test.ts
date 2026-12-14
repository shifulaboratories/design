import { test } from "node:test";
import assert from "node:assert/strict";
import { computeRoi, roiSummary, SAMPLE_TASKS } from "../lib/roi";
import { AUDIT_QUESTIONS, scoreAudit } from "../lib/stack-audit";

test("roi adds up hours, money and payback", () => {
  const r = computeRoi({
    tasks: [{ id: "a", name: "Data entry", perWeek: 60, minutes: 10, automatable: 50 }],
    hourlyCost: 40,
    weeksPerYear: 50,
    buildCost: 6000,
    monthlyToolCost: 50,
  });
  assert.equal(r.hoursPerWeek, 10);
  assert.equal(r.savedHoursPerWeek, 5);
  assert.equal(r.savedHoursPerYear, 250);
  assert.equal(r.grossSavingPerYear, 10_000);
  assert.equal(r.netSavingPerYear, 9_400);
  assert.ok(Math.abs(r.paybackMonths! - 6000 / (9400 / 12)) < 1e-9);
});

test("roi clamps bad input and has no payback without a build cost", () => {
  const r = computeRoi({
    tasks: [{ id: "a", name: "", perWeek: -5, minutes: NaN, automatable: 400 }],
    hourlyCost: 30,
    weeksPerYear: 99,
  });
  assert.equal(r.savedHoursPerWeek, 0);
  assert.equal(r.paybackMonths, null);
  const s = computeRoi({ tasks: SAMPLE_TASKS, hourlyCost: 35, weeksPerYear: 48 });
  assert.ok(s.savedHoursPerWeek > 0);
  assert.match(roiSummary({ tasks: SAMPLE_TASKS, hourlyCost: 35, weeksPerYear: 48 }, s, (n) => `$${Math.round(n)}`), /Hours saved/);
});

test("every audit question has four options scored 0 to 3, and weak ones carry a fix", () => {
  for (const q of AUDIT_QUESTIONS) {
    assert.deepEqual(q.options.map((o) => o.score), [0, 1, 2, 3], q.id);
    for (const o of q.options) if (o.score <= 1) assert.ok(o.fix, `${q.id}: ${o.label}`);
  }
  assert.equal(new Set(AUDIT_QUESTIONS.map((q) => q.id)).size, AUDIT_QUESTIONS.length);
});

test("audit scoring finds the weakest area and its fixes", () => {
  const answers = Object.fromEntries(AUDIT_QUESTIONS.map((q) => [q.id, q.area === "crm" ? 0 : 3]));
  const r = scoreAudit(answers);
  assert.equal(r.weakest, "crm");
  assert.equal(r.areas.find((a) => a.key === "crm")!.score, 0);
  assert.equal(r.areas.find((a) => a.key === "website")!.score, 100);
  assert.ok(r.fixes.length > 0 && r.fixes.every((f) => f.area === "crm"));
  assert.equal(r.answered, AUDIT_QUESTIONS.length);

  const best = scoreAudit(Object.fromEntries(AUDIT_QUESTIONS.map((q) => [q.id, 3])));
  assert.equal(best.overall, 100);
  assert.equal(best.tier.label, "Well run");
  assert.equal(best.fixes.length, 0);
  assert.equal(scoreAudit({}).answered, 0);
});
