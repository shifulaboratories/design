/**
 * Draws one component. The library's page sends its code; this turns the TypeScript into JavaScript,
 * loads npm packages from esm.sh and renders it. It has no access to the library (see _headers).
 */
const REACT = "19.3.1";
const cdn = (spec) => (/^react(-dom)?(\/|$)/.test(spec) ? `https://esm.sh/${spec.replace(/^(react(?:-dom)?)/, `$1@${REACT}`)}` : `https://esm.sh/${spec}?deps=react@${REACT},react-dom@${REACT}`);
let failed = false;
const say = (message) => {
  if (failed) return;
  failed = message.frame === "failed";
  parent.postMessage(message, "*");
};
const blob = (code) => URL.createObjectURL(new Blob([code], { type: "text/javascript" }));

const HELPERS = {
  "lib/utils": `import { clsx } from "${cdn("clsx")}"; import { twMerge } from "${cdn("tailwind-merge")}"; export const cn = (...a) => twMerge(clsx(a));`,
};
/** Parts of Next.js that components often use, as plain elements. */
const el = `import { createElement } from "${cdn("react")}";`;
const NEXT = {
  "next/link": `${el} export default ({ prefetch, replace, scroll, href, ...p }) => createElement("a", { href: typeof href === "string" ? href : "#", ...p });`,
  "next/image": `${el} export default ({ fill, priority, loader, quality, placeholder, blurDataURL, unoptimized, src, style, ...p }) => createElement("img", { src: src?.src ?? src, style: fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style, ...p });`,
  "next/navigation": `const r = { push() {}, replace() {}, back() {}, refresh() {}, prefetch() {} }; export const useRouter = () => r; export const usePathname = () => "/"; export const useSearchParams = () => new URLSearchParams(); export const useParams = () => ({});`,
  "next/dynamic": `import { createElement, lazy, Suspense } from "${cdn("react")}"; export default (load) => { const C = lazy(async () => { const m = await load(); return { default: m.default ?? m }; }); return (p) => createElement(Suspense, null, createElement(C, p)); };`,
  "next-themes": `export const useTheme = () => ({ theme: "light", resolvedTheme: "light", setTheme() {} }); export const ThemeProvider = ({ children }) => children;`,
};

function standIns(file, names = "") {
  const wanted = [...(names.match(/\{([^}]*)\}/)?.[1] ?? "").split(",")].map((n) => n.trim().split(/\s+as\s+/)[0]).filter((n) => /^\w+$/.test(n));
  const TAGS = { Button: "button", Input: "input", Textarea: "textarea", Label: "label", Badge: "span" };
  const LOOK = {
    Button: "inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm text-primary-foreground",
    Input: "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm",
    Textarea: "w-full rounded-md border border-input bg-transparent p-3 text-sm",
    Badge: "inline-flex rounded-md border border-border px-2 py-0.5 text-xs",
    Card: "rounded-xl border border-border bg-card p-6",
  };
  const part = (n) => `({ className = "", children, type, placeholder, defaultValue, htmlFor, id }) => createElement("${TAGS[n] ?? "div"}", { className: "${LOOK[n] ?? ""} " + className, type, placeholder, defaultValue, htmlFor, id }, children)`;
  return `${el} ${wanted.map((n) => `export const ${n} = ${/^[A-Z]/.test(n) ? part(n) : "() => undefined"};`).join(" ")} export default ${part(file)};`;
}

const last = (path) => path.split("/").at(-1).replace(/\.\w+$/, "");

async function draw({ files, entry, example, css, fonts, dark }) {
  document.documentElement.classList.toggle("dark", !!dark);
  if (fonts) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: fonts }));
  const sheet = document.createElement("style");
  sheet.type = "text/tailwindcss";
  sheet.textContent = `@import "tailwindcss";\n@custom-variant dark (&:is(.dark *));\n@layer base { * { border-color: var(--border); } }\n${css}`;
  document.head.append(sheet);

  const [{ transform }, React, { createRoot }] = await Promise.all([import("https://esm.sh/sucrase@3.35.0"), import(cdn("react")), import(cdn("react-dom/client"))]);
  const built = new Map();
  const building = new Set();
  const exact = (path) => files.find((f) => f.path.replace(/\.\w+$/, "") === path.replace(/\.\w+$/, ""));

  function find(spec) {
    if (spec.startsWith("@/") || spec.startsWith("~/")) return exact(spec.slice(2)) ?? files.find((f) => last(f.path) === last(spec));
    return files.find((f) => last(f.path) === last(spec));
  }
  function address(spec, from, names) {
    if (/^(https?:|blob:|data:)/.test(spec)) return spec;
    if (NEXT[spec]) return blob(NEXT[spec]);
    if (!/^(\.|@\/|~\/)/.test(spec)) return cdn(spec);
    const file = find(spec);
    if (file) return module(file);
    if (last(spec) === "utils") return blob(HELPERS["lib/utils"]);
    // Examples often use other parts of the site they came from. Plain elements stand in for those.
    if (from === "example.tsx") return blob(standIns(last(spec), names));
    throw new Error(`${last(from)} needs ${spec}, which isn't in the library.`);
  }
  function compile(code, path) {
    const js = transform(code, { transforms: ["typescript", "jsx"], jsxRuntime: "automatic", production: true, filePath: path }).code;
    return js
      .replace(/^\s*import\s*["'][^"']+\.css["'];?/gm, "")
      .replace(/(?:\bimport\s+([^"';()]*?))?(\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*|;\s*import\s*)(["'])([^"'\s]+)\3/gm, (all, names, before, q, spec) => all.replace(`${q}${spec}${q}`, () => `${q}${address(spec, path, names)}${q}`));
  }
  function module(file) {
    if (built.has(file)) return built.get(file);
    if (building.has(file)) throw new Error(`${last(file.path)} imports itself.`);
    building.add(file);
    const url = blob(compile(file.content, file.path));
    built.set(file, url);
    return url;
  }

  const main = files.find((f) => f.path === entry) ?? files.at(-1);
  const source = example ? { path: "example.tsx", content: example } : main;
  const exports = await import(example ? blob(compile(example, source.path)) : module(main));
  const isPart = (v) => typeof v === "function" || (v && typeof v === "object" && "$$typeof" in v);
  const named = Object.entries(exports).filter(([k, v]) => /^[A-Z]/.test(k) && isPart(v));
  const wanted = last(source.path).replace(/-/g, "").toLowerCase();
  const Shown = isPart(exports.default) ? exports.default : (named.find(([k]) => k.toLowerCase() === wanted) ?? named[0])?.[1];
  if (!Shown) throw new Error("Nothing to draw: this is a helper, not a component.");

  class Guard extends React.Component {
    state = { failed: false };
    static getDerivedStateFromError() {
      return { failed: true };
    }
    componentDidCatch(e) {
      say({ frame: "failed", why: e.message });
    }
    render() {
      return this.state.failed ? null : this.props.children;
    }
  }
  const root = document.querySelector("#root > div");
  createRoot(root).render(React.createElement(Guard, null, React.createElement(Shown, example ? null : { children: main === source ? last(main.path) : undefined })));
  await document.fonts?.ready;
  await new Promise((r) => setTimeout(r, 250));
  // Small things, like a button, keep their own size and sit in the middle. Sections go edge to edge.
  const parts = [...root.children].map((child) => ({ look: getComputedStyle(child), box: child.getBoundingClientRect() })).filter(({ look }) => look.position !== "fixed" && look.position !== "absolute");
  const small = parts.length > 0 && parts.every(({ look }) => look.display.startsWith("inline"));
  root.classList.toggle("small", small);
  const wide = small ? root.getBoundingClientRect().width : Math.max(0, ...parts.map(({ box }) => box.width));
  const tall = root.getBoundingClientRect().height;
  if (small || wide < innerWidth - 2 || tall < innerHeight * 0.7) root.parentElement.classList.add("padded");
  say({ frame: "drawn", wide, tall });
}

let started = false;
addEventListener("message", (e) => {
  if (e.source !== parent || started) return;
  started = true;
  draw(e.data).catch((err) => say({ frame: "failed", why: String(err?.message ?? err) }));
});
addEventListener("error", (e) => say({ frame: "failed", why: e.message }));
say({ frame: "ready" });
