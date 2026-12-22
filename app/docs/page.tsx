import type { Metadata } from "next";
import { highlight } from "@/lib/highlight";
import { Eyebrow } from "@/components/site/eyebrow";
import { Command } from "@/components/site/copy-button";
import { PageHeader } from "@/components/site/page-header";
import { defaultTheme, themes, themeToCss } from "@/lib/themes";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pageMetadata } from "@/lib/seo";
import { installCommand, MCP_URL, mcpCommand } from "@/lib/links";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/docs");

const toc = [
  ["requirements", "Requirements"],
  ["cli", "Install with the shadcn CLI"],
  ["agent", "Build with your agent"],
  ["manual", "Install by hand"],
  ["themes", "Themes"],
  ["tokens", "Tokens"],
  ["utilities", "Utilities"],
  ["new-theme", "Make your own theme"],
  ["contribute", "Contribute"],
];

async function code(source: string, lang: string) {
  return highlight(source, lang);
}

function Code({ html }: { html: string }) {
  return <div className="overflow-x-auto border border-border bg-[#101010] p-5" dangerouslySetInnerHTML={{ __html: html }} />;
}

function H2({ id, n, children }: { id: string; n: string; children: React.ReactNode }) {
  return (
    <div id={id} className="flex scroll-mt-24 flex-col gap-3 pt-6">
      <Eyebrow index={n}>{toc.find(([t]) => t === id)?.[1]}</Eyebrow>
      <h2 className="display text-3xl">{children}</h2>
    </div>
  );
}

export default async function DocsPage() {
  const utils = readFileSync(join(process.cwd(), "lib/utils.ts"), "utf8");
  const [cssHtml, utilsHtml, usageHtml, newThemeHtml, cursorHtml, promptHtml] = await Promise.all([
    code(themeToCss(defaultTheme), "css"),
    code(utils, "ts"),
    code(
      `import { Hero } from "@/components/ui/hero";

export default function Page() {
  return (
    <Hero
      eyebrow="A studio of vertical properties"
      title={["Know the trade.", "Pick the tools.", "Do the work."]}
      description="Most of what looks complicated is just badly packaged."
      primary={{ label: "See the work", href: "/work" }}
    />
  );
}`,
      "tsx",
    ),
    code(
      `:root {
  /* start from any theme, then change what you like */
  --background: #0f1412;
  --foreground: #e9f0ec;
  --accent: #2fd17a;
  --primary: #e9f0ec;
  --radius: 6px;
  --display-font: "Fraunces", Georgia, serif;
  --label-transform: none;
}`,
      "css",
    ),
    code(JSON.stringify({ mcpServers: { "shifu-design": { url: MCP_URL } } }, null, 2), "json"),
    code(
      `Using the shifu-design MCP server, build a landing page for a plumbing company.
Use the soft theme. Plan the page first and show me the plan, then install
each component and put the page together in app/page.tsx.`,
      "text",
    ),
  ]);

  return (
    <>
      <PageSchema path="/docs" />
      <PageHeader
        eyebrow="Docs"
        title="Set it up once. Copy forever."
        description="The library assumes React, Tailwind CSS v4 and a cn() helper. Next.js is what we use, but nothing here depends on it."
      />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 lg:grid-cols-[220px_1fr] [&>*]:min-w-0">
        <nav className="flex flex-col gap-2 lg:sticky lg:top-24 lg:self-start">
          <p className="label mb-2 text-muted">On this page</p>
          {toc.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="text-sm text-muted hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <article className="flex max-w-3xl flex-col gap-6 text-[15px] leading-relaxed [&_p]:text-muted [&_p_code]:font-mono [&_p_code]:text-[13px] [&_p_code]:text-foreground">
          <H2 id="requirements" n="01">What you need</H2>
          <p>
            A React project with Tailwind CSS v4. Next.js 15 or later is the tested path. Install the two small
            packages every component uses:
          </p>
          <Command value="npm install clsx tailwind-merge lucide-react" />

          <H2 id="cli" n="02">The fast way</H2>
          <p>
            Every component and theme is published as a{" "}
            <a className="text-foreground underline underline-offset-4" href="https://ui.shadcn.com/docs/registry">shadcn registry</a>{" "}
            item. If your project already uses shadcn, add a theme and then any component by URL. The CLI pulls in
            the <code>cn()</code> helper and anything the component depends on.
          </p>
          <Command value="npx shadcn@latest add https://design.shifulab.com/r/theme-soft.json" />
          <Command value="npx shadcn@latest add https://design.shifulab.com/r/pricing.json" />

          <H2 id="agent" n="03">Build with your agent</H2>
          <p>
            The library has a free MCP server, so Claude Code, Cursor or VS Code can find, install and put components
            together for you. No account needed. In Claude Code, run this in your project:
          </p>
          <Command value={mcpCommand} />
          <p>
            In Cursor, add it to <code>.cursor/mcp.json</code> (VS Code uses <code>.vscode/mcp.json</code> with{" "}
            <code>servers</code> instead of <code>mcpServers</code>):
          </p>
          <Code html={cursorHtml} />
          <p>Then ask for a page by what it&apos;s for. The agent plans the sections, shows you, then installs each part:</p>
          <Code html={promptHtml} />

          <H2 id="manual" n="04">By hand</H2>
          <p>
            Paste a theme into <code>app/globals.css</code> under <code>@import &quot;tailwindcss&quot;;</code>.
            This is the Soft theme, the default. Every other theme is at{" "}
            <code>/r/theme-&lt;name&gt;.json</code>.
          </p>
          <Code html={cssHtml} />
          <p>
            Add the helper at <code>lib/utils.ts</code>:
          </p>
          <Code html={utilsHtml} />
          <p>
            Then copy any component file into <code>components/ui/</code> and use it:
          </p>
          <Code html={usageHtml} />
          <p>
            Load the fonts the theme lists (for Soft: Inter and JetBrains Mono) with{" "}
            <code>next/font/google</code> or a stylesheet. The tokens fall back to system fonts if you skip this.
          </p>

          <H2 id="themes" n="05">Every theme</H2>
          <p>
            Each theme is one registry item. Install one and every component follows it. Soft is the default.
          </p>
          <ul className="flex flex-col gap-2">
            {themes.map((t) => (
              <li key={t.slug} className="flex flex-col gap-1">
                <span className="text-sm">
                  {t.name} <span className="text-muted">· {t.tagline}</span>
                </span>
                <Command value={installCommand([`theme-${t.slug}`])} />
              </li>
            ))}
          </ul>

          <H2 id="tokens" n="06">Tokens</H2>
          <p>
            Colours: <code>background</code>, <code>surface</code>, <code>surface-2</code>, <code>foreground</code>,{" "}
            <code>muted</code>, <code>border</code>, <code>primary</code>, <code>accent</code>, plus{" "}
            <code>success</code>, <code>warning</code> and <code>danger</code>. Shape: <code>radius</code>,{" "}
            <code>pill-radius</code>, <code>control-radius</code> (buttons and tabs) and <code>shadow</code>. Type: <code>display-font</code>, <code>body-font</code>,{" "}
            <code>mono-font</code>, the display tracking and weight, and four <code>label-*</code> tokens that decide
            whether small labels are mono caps (Shifu) or plain sentence case (Soft). Four optional tokens
            change feel rather than colour: <code>control-height</code> (button and input height; Field uses 3rem,
            Console 2rem), <code>numeric</code> (tabular figures in Console and Ledger Pro), <code>canvas</code> (a
            gradient behind the page in Glass) and <code>surface-blur</code> (frosted surfaces in Glass). Leave them out
            and they default to 2.5rem, normal and none.
          </p>

          <H2 id="utilities" n="07">Utilities you get</H2>
          <p>
            Tokens become normal Tailwind classes: <code>bg-surface</code>, <code>text-muted</code>,{" "}
            <code>border-border</code>, <code>bg-accent</code>, <code>rounded-ui</code>, <code>rounded-pill</code>,{" "}
            <code>shadow-ui</code>, <code>font-display</code>. Three custom utilities carry the type system:{" "}
            <code>display</code> for headlines, <code>label</code> for small labels, and <code>label-case</code>{" "}
            for buttons that should follow the label style at any size.
          </p>

          <H2 id="new-theme" n="08">Your own theme</H2>
          <p>
            Start from the closest theme and override a handful of variables. Four or five changes are usually
            enough to make a site feel like its own thing.
          </p>
          <Code html={newThemeHtml} />
          <p>
            To add a theme to this site, add an entry to <code>lib/themes.ts</code>. It shows up in the registry
            automatically.
          </p>

          <H2 id="contribute" n="09">Contribute</H2>
          <p>
            The library is MIT licensed and lives on{" "}
            <a className="text-foreground underline underline-offset-4" href="https://github.com/shifulaboratories/design">GitHub</a>.
            A new component is three files: the component in <code>components/ui/</code>, a demo in{" "}
            <code>registry/demos/</code> and one line in <code>registry/index.ts</code>. Keep it to one file, use
            only tokens for colour and shape, and check it in every theme.
          </p>
        </article>
      </div>
    </>
  );
}
