/**
 * Renders a 1200×630 social card for every page in lib/seo.ts to public/og/<path>.png,
 * plus public/og/logo.png for structured data.
 *
 * Cards are drawn at build time with next/og (Satori + resvg) and served as static
 * assets, so nothing image-related ships in the Cloudflare Worker (3 MB free-plan cap).
 * Unchanged cards are skipped using a hash of their inputs.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE, SITE_URL, ogImagePath, seoPages, type SeoPage } from "../lib/seo";
import { getTheme, themes, themeTokens, type Theme } from "../lib/themes";

const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "public");
const CACHE = join(OUT, "og/.cache.json");
const font = (pkg: string, file: string) => readFileSync(join(ROOT, "node_modules/@fontsource", pkg, "files", file));
const fonts = [
  { name: "Instrument Sans", data: font("instrument-sans", "instrument-sans-latin-500-normal.woff"), weight: 500 as const, style: "normal" as const },
  { name: "Instrument Sans", data: font("instrument-sans", "instrument-sans-latin-400-normal.woff"), weight: 400 as const, style: "normal" as const },
  { name: "JetBrains Mono", data: font("jetbrains-mono", "jetbrains-mono-latin-500-normal.woff"), weight: 500 as const, style: "normal" as const },
];

// shifulab.com brand.
const BG = "#101010";
const INK = "#F1EFEA";
const MUTED = "#9a978f";
const LINE = "rgba(241,239,234,0.14)";
const ORANGE = "#FF4D00";
const MARK = "M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z";

const mono = { fontFamily: "JetBrains Mono", fontSize: 20, letterSpacing: 2.4, textTransform: "uppercase" as const };

function Mark({ size, color = ORANGE }: { size: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <path d={MARK} fill={color} />
    </svg>
  );
}

/** A strip of the theme's colours: the card's link to the theme it's drawn in. */
function Swatches({ theme }: { theme: Theme }) {
  const t = themeTokens(theme);
  const keys = ["background", "surface", "primary", "accent", "success", "warning", "danger"] as const;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ display: "flex", border: `1px solid ${LINE}` }}>
        {keys.map((k) => (
          <div key={k} style={{ width: 34, height: 34, background: t[k] }} />
        ))}
      </div>
      <span style={{ ...mono, fontSize: 18, color: MUTED }}>{theme.name} theme</span>
    </div>
  );
}

/** Every theme's accent, for site-wide pages. */
function AllThemes() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ display: "flex", border: `1px solid ${LINE}` }}>
        {themes.map((th) => (
          <div key={th.slug} style={{ width: 26, height: 34, background: themeTokens(th).accent }} />
        ))}
      </div>
      <span style={{ ...mono, fontSize: 18, color: MUTED }}>{themes.length} themes</span>
    </div>
  );
}

function Card({ page }: { page: SeoPage }) {
  const theme = page.theme ? getTheme(page.theme) : undefined;
  const title = page.card?.title ?? page.title;
  const size = title.length > 48 ? 64 : title.length > 28 ? 76 : 92;
  const text = page.card?.text ?? page.description;
  const desc = text.length > 150 ? `${text.slice(0, 147).replace(/\s+\S*$/, "")}…` : text;
  // Short paths read well on the card; long ones would wrap, so they get the domain alone.
  const host = SITE_URL.replace("https://", "");
  const url = page.path !== "/" && host.length + page.path.length <= 44 ? `${host}${page.path}` : host;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: BG, color: INK, fontFamily: "Instrument Sans", border: `1px solid ${LINE}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "36px 56px", borderBottom: `1px solid ${LINE}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark size={34} />
          <span style={{ fontSize: 26, fontWeight: 500, letterSpacing: 2 }}>SHIFU</span>
          <span style={{ ...mono, color: MUTED }}>Design Library</span>
        </div>
        <span style={{ ...mono, color: ORANGE }}>{page.eyebrow}</span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, padding: "0 56px" }}>
        <div style={{ fontSize: size, fontWeight: 500, letterSpacing: -size * 0.035, lineHeight: 1.02, maxWidth: 1040 }}>{title}</div>
        <div style={{ fontSize: 28, fontWeight: 400, lineHeight: 1.35, color: MUTED, maxWidth: 1000 }}>{desc}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "28px 56px", borderTop: `1px solid ${LINE}` }}>
        {theme ? <Swatches theme={theme} /> : <AllThemes />}
        <span style={{ ...mono, fontSize: 18, color: MUTED, letterSpacing: 1 }}>{url}</span>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BG }}>
      <Mark size={340} />
    </div>
  );
}

async function render(el: React.ReactElement, size: { width: number; height: number }) {
  const res = new ImageResponse(el, { ...size, fonts });
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const started = Date.now();
  const self = readFileSync(__filename, "utf8");
  const cache: Record<string, string> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
  const next: Record<string, string> = {};
  let drawn = 0;

  const jobs: { file: string; key: string; el: () => React.ReactElement; size: { width: number; height: number } }[] = [
    ...seoPages().map((page) => ({
      file: ogImagePath(page.path),
      key: JSON.stringify([page, page.theme ? themeTokens(getTheme(page.theme)) : themes.map((t) => themeTokens(t).accent)]),
      el: () => <Card page={page} />,
      size: OG_SIZE,
    })),
    { file: "/og/logo.png", key: "logo", el: () => <Logo />, size: { width: 512, height: 512 } },
  ];

  for (const job of jobs) {
    const hash = createHash("sha1").update(self).update(job.key).digest("hex");
    const out = join(OUT, job.file);
    next[job.file] = hash;
    if (cache[job.file] === hash && existsSync(out)) continue;
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, await render(job.el(), job.size));
    drawn++;
  }
  writeFileSync(CACHE, JSON.stringify(next));
  console.log(`og: ${drawn} drawn, ${jobs.length - drawn} unchanged, ${Date.now() - started} ms`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
