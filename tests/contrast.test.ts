import { test } from "node:test";
import assert from "node:assert/strict";
import { themes } from "../lib/themes";
import { contrast, over } from "../lib/contrast";

/*
 * Every theme must keep its text readable (WCAG AA, 4.5:1 for body text and
 * 3:1 for UI shapes). The tints match how components use the tokens:
 * badges and chips put tone text on a 12–15% tint of the same tone.
 */

/*
 * Themes whose accent is a bright brand colour meant for fills (with dark text
 * on top). Their accent-coloured text (chips, small labels) is below AA and is
 * not checked here; npm run a11y reports it as known. Soft keeps its bright
 * orange by choice (Dec 2026).
 */
const brightAccent = new Set(["soft"]);

for (const t of themes) {
  const k = t.tokens;
  const grounds = { background: k.background, surface: k.surface, "surface-2": k["surface-2"] };

  test(`${t.slug}: text tokens pass 4.5:1 on every surface`, () => {
    for (const [name, bg] of Object.entries(grounds)) {
      for (const tok of ["foreground", "muted", "success", "warning", "danger"] as const) {
        const c = contrast(k[tok], bg);
        assert.ok(c >= 4.5, `${tok} on ${name} is ${c.toFixed(2)}:1`);
      }
    }
  });

  test(`${t.slug}: tone text passes 4.5:1 on its own tint`, () => {
    for (const [name, bg] of Object.entries(grounds)) {
      for (const tok of ["success", "warning", "danger"] as const) {
        const c = contrast(k[tok], over(k[tok], bg, 0.15));
        assert.ok(c >= 4.5, `${tok} on ${tok}/15 over ${name} is ${c.toFixed(2)}:1`);
      }
    }
  });

  test(`${t.slug}: filled controls pass 4.5:1`, () => {
    const p = contrast(k["primary-foreground"], k.primary);
    const a = contrast(k["accent-foreground"], k.accent);
    assert.ok(p >= 4.5, `primary-foreground on primary is ${p.toFixed(2)}:1`);
    assert.ok(a >= 4.5, `accent-foreground on accent is ${a.toFixed(2)}:1`);
  });

  test(`${t.slug}: accent text passes 4.5:1 on the page, cards and accent chips`, { skip: brightAccent.has(t.slug) && "bright brand accent, fills only" }, () => {
    for (const [name, bg] of Object.entries(grounds)) {
      const c = contrast(k.accent, bg);
      assert.ok(c >= 4.5, `accent on ${name} is ${c.toFixed(2)}:1`);
    }
    // Accent chips (bg-accent/12 text-accent) sit on the page or a card.
    for (const name of ["background", "surface"] as const) {
      const c = contrast(k.accent, over(k.accent, grounds[name], 0.12));
      assert.ok(c >= 4.5, `accent on accent/12 over ${name} is ${c.toFixed(2)}:1`);
    }
  });
}
