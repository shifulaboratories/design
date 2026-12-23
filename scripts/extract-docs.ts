/**
 * Reads every component with the TypeScript compiler and pulls out the docs
 * each component page shows: its exported components, their props (type, default, required,
 * JSDoc), the header's summary / "Use when:" / "Usage:" example, and accessibility facts found
 * in the source (roles, aria attributes, keyboard handling, focus rings, reduced motion).
 *
 * Called by scripts/build-registry.ts, which writes the result to registry/__generated__/docs.json.
 * Nothing here is bundled into the app: the typescript package stays a dev dependency.
 */
import { componentFile } from "../registry/index";
import ts from "typescript";
import { join } from "node:path";
import type { ComponentDocs, ExportDoc, PropDoc } from "../lib/component-docs";

const ROOT = join(__dirname, "..");

const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const FORMAT = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType;

/** Parses the file's top JSDoc block: summary, "Use when:" and the fenced "Usage:" example. */
export function parseHeader(src: string): Pick<ComponentDocs, "summary" | "useWhen" | "usage"> {
  const m = src.match(/^(?:\s*["']use client["'];?\s*)?\/\*\*([\s\S]*?)\*\//);
  if (!m) return {};
  const body = m[1]
    .split("\n")
    .map((l) => l.replace(/^\s*\* ?/, ""))
    .join("\n")
    .trim();
  const usage = body.match(/Usage:\s*```(?:tsx|jsx)?\n([\s\S]*?)```/)?.[1]?.replace(/\s+$/, "");
  const useWhen = body.match(/Use when:\s*([\s\S]*?)(?:\n\s*\n|$)/)?.[1]?.replace(/\s+/g, " ").trim();
  const first = body.split(/\n\s*\n/)[0]?.replace(/\s+/g, " ").trim();
  // "StatCard: a headline number…" → "A headline number…"
  const summary = first?.replace(/^[A-Z][A-Za-z0-9, ]*:\s*/, "").replace(/^./, (c) => c.toUpperCase());
  return { summary: summary || undefined, useWhen: useWhen || undefined, usage: usage || undefined };
}

const isExternal = (d: ts.Declaration) => d.getSourceFile().fileName.includes("node_modules");

function typeText(checker: ts.TypeChecker, type: ts.Type, node: ts.Node): string {
  // Show literal unions in full ("sm" | "md" | "lg") rather than the alias name ("Size"),
  // since the alias is usually private to the file and means nothing to a reader.
  if (type.isUnion()) {
    const parts = type.types.filter((t) => !(t.flags & ts.TypeFlags.Undefined));
    // boolean shows up as true | false.
    const hasTrue = parts.some((t) => checker.typeToString(t) === "true");
    const hasFalse = parts.some((t) => checker.typeToString(t) === "false");
    const out: string[] = [];
    for (const t of parts) {
      const s = checker.typeToString(t, node, FORMAT);
      if (hasTrue && hasFalse && (s === "true" || s === "false")) {
        if (!out.includes("boolean")) out.push("boolean");
      } else out.push(s);
    }
    const alias = type.aliasSymbol && !type.aliasSymbol.declarations?.some(isExternal) ? null : type.aliasSymbol;
    if (alias && parts.length > 6) return checker.typeToString(type, node, FORMAT).replace(/ \| undefined$/, "");
    return out.join(" | ");
  }
  return checker.typeToString(type, node, FORMAT);
}

/** Default values written as destructuring initialisers: ({ tone = "accent" }) → { tone: '"accent"' }. */
function defaultsOf(param: ts.ParameterDeclaration): Record<string, string> {
  const out: Record<string, string> = {};
  if (ts.isObjectBindingPattern(param.name))
    for (const el of param.name.elements) {
      if (!el.initializer) continue;
      const key = (el.propertyName ?? el.name).getText();
      out[key] = el.initializer.getText();
    }
  return out;
}

/** Names of external prop types a component spreads in, e.g. React.ButtonHTMLAttributes<HTMLButtonElement>. */
function inheritedFrom(checker: ts.TypeChecker, param: ts.ParameterDeclaration): string[] {
  const found = new Set<string>();
  const visit = (node: ts.TypeNode | undefined, depth = 0) => {
    if (!node || depth > 4) return;
    if (ts.isIntersectionTypeNode(node)) return node.types.forEach((t) => visit(t, depth + 1));
    if (ts.isParenthesizedTypeNode(node)) return visit(node.type, depth + 1);
    if (ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)) {
      const target = ts.isTypeReferenceNode(node) ? node.typeName : node.expression;
      const sym = checker.getSymbolAtLocation(target);
      const real = sym && sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
      const decl = real?.declarations?.[0];
      if (!decl) return;
      if (isExternal(decl)) {
        // Omit<X, "y"> → look inside, since X is what's inherited.
        if (/^(Omit|Pick|Partial)$/.test(target.getText()) && node.typeArguments?.[0]) return visit(node.typeArguments[0], depth + 1);
        found.add(node.getText().replace(/\s+/g, " "));
        return;
      }
      if (ts.isInterfaceDeclaration(decl))
        for (const h of decl.heritageClauses ?? []) for (const t of h.types) visit(t, depth + 1);
      if (ts.isTypeAliasDeclaration(decl)) visit(decl.type, depth + 1);
    }
  };
  visit(param.type);
  return [...found];
}

function propsOf(checker: ts.TypeChecker, fn: ts.SignatureDeclaration): Pick<ExportDoc, "props" | "inherits"> {
  const param = fn.parameters[0];
  if (!param) return { props: [] };
  const type = checker.getTypeAtLocation(param);
  const defaults = defaultsOf(param);
  const props: PropDoc[] = [];
  for (const sym of checker.getPropertiesOfType(type)) {
    const decls = sym.declarations ?? [];
    // Native DOM/React props are summarised by `inherits`, not listed one by one.
    if (decls.length && decls.every(isExternal)) continue;
    const t = checker.getTypeOfSymbolAtLocation(sym, param);
    const doc = ts.displayPartsToString(sym.getDocumentationComment(checker)).trim();
    const tagDefault = sym
      .getJsDocTags(checker)
      .find((t) => t.name === "default")
      ?.text?.map((p) => p.text)
      .join("");
    props.push({
      name: sym.name,
      type: typeText(checker, t, param),
      required: !(sym.flags & ts.SymbolFlags.Optional),
      default: defaults[sym.name] ?? tagDefault?.trim(),
      description: doc || undefined,
    });
  }
  // Required first, then the order they're declared in.
  props.sort((a, b) => Number(b.required) - Number(a.required));
  const inherits = inheritedFrom(checker, param);
  return inherits.length ? { props, inherits } : { props };
}

/** JSDoc on the export itself (above `export function X`). */
function docOf(checker: ts.TypeChecker, node: ts.Node): string | undefined {
  const sym = checker.getSymbolAtLocation((node as ts.FunctionDeclaration).name ?? node);
  const text = sym ? ts.displayPartsToString(sym.getDocumentationComment(checker)).trim() : "";
  return text || undefined;
}

/** Facts about accessibility that can be read straight from the source. */
export function a11yFacts(src: string): string[] {
  const facts: string[] = [];
  const roles = [...new Set([...src.matchAll(/\brole(?:=\{?|:\s*)["']([a-z]+)["']|\brole=\{[^}]*?\?\s*["']([a-z]+)["']\s*:\s*["']([a-z]+)["']/g)].flatMap((m) => m.slice(1).filter(Boolean)))];
  if (roles.length) facts.push(`Sets ARIA role${roles.length > 1 ? "s" : ""} ${roles.map((r) => `\`${r}\``).join(", ")}.`);
  const keys = [...new Set([...src.matchAll(/["'](ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|Enter|Escape| )["']|\b(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|Escape):/g)].map((m) => (m[1] === " " ? "Space" : m[1] ?? m[2])))];
  if (/onKeyDown|onKeyUp/.test(src))
    facts.push(keys.length ? `Keyboard support: ${keys.join(", ")}.` : "Handles keyboard input.");
  if (/aria-live|role=["']status["']|role=["']alert["']/.test(src)) facts.push("Announces changes to screen readers through a live region.");
  const aria = [...new Set([...src.matchAll(/\b(aria-(?:label|labelledby|describedby|current|selected|checked|pressed|expanded|controls|valuenow|busy|invalid|sort|activedescendant|modal|haspopup))\b/g)].map((m) => m[1]))];
  if (aria.length) facts.push(`Uses ${aria.map((a) => `\`${a}\``).join(", ")}.`);
  if (/aria-hidden/.test(src)) facts.push("Decorative icons and shapes are hidden from screen readers with `aria-hidden`.");
  if (/sr-only/.test(src)) facts.push("Includes screen-reader-only text where the visual alone would be unclear.");
  if (/<caption|<th\b/.test(src)) facts.push("Uses real table markup (`<table>`, header cells) so rows and columns are announced.");
  if (/<button\b/.test(src)) facts.push("Interactive parts are native `<button>` elements, so they work with Tab, Enter and Space.");
  if (/<label\b|htmlFor=/.test(src)) facts.push("Form controls have visible `<label>`s tied to their inputs.");
  if (/focus-visible:/.test(src)) facts.push("Shows a visible focus ring on keyboard focus.");
  if (/motion-reduce:|prefers-reduced-motion|useReducedMotion|usePointer|useFrame/.test(src)) facts.push("Turns off its animation for people who prefer reduced motion.");
  if (/<svg\b/.test(src) && /role=["']img["']|<title>|aria-label=/.test(src)) facts.push("Charts and graphics carry a text alternative.");
  return facts;
}

/** Extracts docs for every named component. Type-checks them as one program, so it takes a few seconds. */
export function extractDocs(names: string[]): Record<string, ComponentDocs> {
  const configPath = join(ROOT, "tsconfig.json");
  const config = ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, ROOT);
  const files = names.map((n) => join(ROOT, componentFile(n)));
  const program = ts.createProgram(files, { ...config.options, noEmit: true });
  const checker = program.getTypeChecker();

  const out: Record<string, ComponentDocs> = {};
  for (const [i, name] of names.entries()) {
    const sf = program.getSourceFile(files[i]);
    if (!sf) throw new Error(`extract-docs: could not read ${componentFile(name)}`);
    const src = sf.getFullText();
    const exports: ExportDoc[] = [];
    const helpers: string[] = [];
    const types: string[] = [];

    const exported = (n: ts.Node) => ts.canHaveModifiers(n) && !!ts.getModifiers(n)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    for (const stmt of sf.statements) {
      if (!exported(stmt)) continue;
      if (ts.isTypeAliasDeclaration(stmt) || ts.isInterfaceDeclaration(stmt)) types.push(stmt.name.text);
      if (ts.isFunctionDeclaration(stmt) && stmt.name) {
        const n = stmt.name.text;
        if (PASCAL.test(n)) exports.push({ name: n, description: docOf(checker, stmt), ...propsOf(checker, stmt) });
        else helpers.push(n);
      }
      if (ts.isVariableStatement(stmt))
        for (const d of stmt.declarationList.declarations) {
          if (!ts.isIdentifier(d.name)) continue;
          const n = d.name.text;
          let init = d.initializer;
          // React.forwardRef(fn) / React.memo(fn)
          if (init && ts.isCallExpression(init) && init.arguments[0]) init = init.arguments[0];
          const fn = init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) ? init : undefined;
          if (fn && PASCAL.test(n)) {
            const sym = checker.getSymbolAtLocation(d.name);
            const doc = sym ? ts.displayPartsToString(sym.getDocumentationComment(checker)).trim() : "";
            exports.push({ name: n, description: doc || undefined, ...propsOf(checker, fn) });
          } else if (fn) helpers.push(n);
        }
    }

    out[name] = {
      name,
      ...parseHeader(src),
      exports,
      helpers,
      types,
      a11y: a11yFacts(src),
      imports: [...src.matchAll(/^import .* from ["']([^"']+)["']/gm)].map((m) => m[1]),
    };
  }
  return out;
}
