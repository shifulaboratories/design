import type { Metadata } from "next";
import { highlight } from "@/lib/highlight";
import { Command } from "@/components/site/copy-button";
import { PageHeader } from "@/components/site/page-header";
import { defaultTheme, themes, themeToCss } from "@/lib/themes";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pageMetadata } from "@/lib/seo";
import { MCP_URL, mcpCommand } from "@/lib/links";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/docs");

const toc = [
  ["requirements", "What you need"],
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
  return <div className="overflow-x-auto bg-surface p-5" dangerouslySetInnerHTML={{ __html: html }} />;
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 pt-12 font-medium first:pt-0">
      {children}
    </h2>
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
        title="Docs"
        description="You need React and Tailwind CSS v4. We use Next.js, but it is optional."
      />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 lg:grid-cols-[220px_1fr] [&>*]:min-w-0">
        <nav aria-label="On this page" className="flex flex-col gap-2 lg:sticky lg:top-24 lg:self-start">
          {toc.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="text-sm text-muted hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <article className="flex max-w-3xl flex-col gap-6 leading-relaxed [&_p]:text-muted [&_p_code]:font-mono [&_p_code]:text-sm [&_p_code]:text-foreground">
          <H2 id="requirements">What you need</H2>
          <p>
            Next.js 15 or later is the tested path. Install the packages every component uses:
          </p>
          <Command value="npm install clsx tailwind-merge lucide-react" />

          <H2 id="cli">Install with the shadcn CLI</H2>
          <p>
            Add a theme, then any component, by URL. The CLI brings in the <code>cn()</code> helper and any other files it needs.
          </p>
          <Command value="npx shadcn@latest add https://design.shifulab.com/r/theme-soft.json" />
          <Command value="npx shadcn@latest add https://design.shifulab.com/r/pricing.json" />

          <H2 id="agent">Build with your agent</H2>
          <p>
            The library has a free MCP server, so your agent can find and install components for you. In Claude Code, run:
          </p>
          <Command value={mcpCommand} />
          <p>
            In Cursor, add it to <code>.cursor/mcp.json</code> (VS Code uses <code>.vscode/mcp.json</code> with{" "}
            <code>servers</code> instead of <code>mcpServers</code>):
          </p>
          <Code html={cursorHtml} />
          <p>Then ask for a page by what it&apos;s for:</p>
          <Code html={promptHtml} />

          <H2 id="manual">Install by hand</H2>
          <p>
            Paste a theme into <code>app/globals.css</code> under <code>@import &quot;tailwindcss&quot;;</code>.
          </p>
          <details>
            <summary className="w-fit cursor-pointer text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              Show the Soft theme CSS
            </summary>
            <div className="mt-4">
              <Code html={cssHtml} />
            </div>
          </details>
          <p>
            Add the helper at <code>lib/utils.ts</code>:
          </p>
          <Code html={utilsHtml} />
          <p>
            Then copy any component file into <code>components/ui/</code> and use it:
          </p>
          <Code html={usageHtml} />
          <p>
            Load the fonts your theme lists with <code>next/font/google</code>. Without them, the tokens fall back to system fonts.
          </p>

          <H2 id="themes">Themes</H2>
          <p>
            Each theme is one install, and every component follows it. Swap <code>theme-soft</code> in the command above for
            any of these:
          </p>
          <ul className="flex flex-col gap-2 text-muted [&_code]:font-mono [&_code]:text-sm [&_code]:text-foreground">
            {themes.map((t) => (
              <li key={t.slug}>
                <code>theme-{t.slug}</code> {t.tagline}
              </li>
            ))}
          </ul>

          <H2 id="tokens">Tokens</H2>
          <ul className="flex flex-col gap-3 text-muted [&_code]:font-mono [&_code]:text-sm [&_code]:text-foreground">
            <li>
              Colour: <code>background</code>, <code>surface</code>, <code>surface-2</code>, <code>foreground</code>,{" "}
              <code>muted</code>, <code>border</code>, <code>primary</code>, <code>accent</code>, <code>success</code>,{" "}
              <code>warning</code>, <code>danger</code>
            </li>
            <li>
              Shape: <code>radius</code>, <code>pill-radius</code>, <code>control-radius</code>, <code>shadow</code>
            </li>
            <li>
              Type: <code>display-font</code>, <code>body-font</code>, <code>mono-font</code>,{" "}
              <code>display-tracking</code>, <code>display-weight</code> and four <code>label-*</code> tokens
            </li>
            <li>
              Optional: <code>control-height</code>, <code>numeric</code>, <code>canvas</code>, <code>surface-blur</code>
            </li>
          </ul>

          <H2 id="utilities">Utilities</H2>
          <p>
            Tokens become Tailwind classes such as <code>bg-surface</code>, <code>text-muted</code> and{" "}
            <code>rounded-ui</code>. Three more set type: <code>display</code> for headlines, <code>label</code> for
            small labels and <code>label-case</code> for buttons.
          </p>

          <H2 id="new-theme">Make your own theme</H2>
          <p>
            Start from the closest theme and change four or five variables.
          </p>
          <Code html={newThemeHtml} />
          <p>
            To add a theme to this site, add an entry to <code>lib/themes.ts</code>.
          </p>

          <H2 id="contribute">Contribute</H2>
          <p>
            The library is MIT licensed and lives on{" "}
            <a className="text-foreground underline underline-offset-4" href="https://github.com/shifulaboratories/shifu-design">GitHub</a>.
            A new component is three files: the component in <code>components/ui/</code>, a demo in{" "}
            <code>registry/demos/</code> and one line in <code>registry/index.ts</code>. Keep it to one file, use
            only tokens for colour and shape, and check it in every theme.
          </p>
        </article>
      </div>
    </>
  );
}
