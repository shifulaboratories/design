import type { Metadata } from "next";
import { Command, CopyButton } from "@/components/site/copy-button";
import { LibraryPreview } from "@/components/site/library-preview";
import { PageHeader } from "@/components/site/page-header";
import { PageSchema } from "@/components/site/page-schema";
import { buttonVariants } from "@/components/ui/button";
import { LIBRARY_REPO_URL } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/library");

const does = [
  ["Copy it, say “add this one”", "Take a component from here or almost any other site. Give your agent the link, and it lands in your library with everything it needs."],
  ["Agents build in your style", "Claude Code, Cursor and Codex read your colours, rules and components before they write a page. They check their work against them too."],
  ["Correct it once", "Tell your agent what was wrong. It becomes a rule every agent follows, with an automatic check where one is possible."],
  ["One file for any agent", "The library writes a design.md with your style and rules, and a stylesheet to build pages from. Give them to agents that can’t connect."],
  ["Change a colour, change it all", "Every component is live. Turn your blue into green and watch the whole library follow before you save."],
  ["Private or public", "It’s a GitHub repository. Who sees it, who changes it and what needs a review are settings you already know."],
];

const ask = `Set up our design library. Make a private copy of ${LIBRARY_REPO_URL} for our company with "Use this template", clone it to a folder where it can stay, then follow its AGENTS.md.`;

export default function LibraryPage() {
  return (
    <>
      <PageSchema path="/library" />
      <PageHeader
        title="Design Library for your company"
        description="Your company’s own component library, in your own GitHub. Your agents add to it and build from it. Free and open source, with nothing to host."
      >
        <div className="flex flex-wrap items-center gap-3">
          <a href={LIBRARY_REPO_URL} className={buttonVariants({ size: "lg", className: "text-sm" })}>
            Get it on GitHub
          </a>
          <a href="#set-up" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
            How to set it up
          </a>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-5">
        <LibraryPreview />

        <ul className="mt-24 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {does.map(([title, text]) => (
            <li key={title}>
              <h2 className="font-medium">{title}</h2>
              <p className="mt-2 leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ul>

        <section id="set-up" aria-labelledby="set-up-title" className="mt-28 scroll-mt-24 grid gap-10 lg:grid-cols-[1fr_1.4fr] [&>*]:min-w-0">
          <div>
            <h2 id="set-up-title" className="display text-5xl">
              Three steps to set up
            </h2>
            <p className="mt-4 max-w-sm leading-relaxed text-muted">You need Node.js 20 or newer and git. There’s nothing to install after that.</p>
          </div>
          <ol className="flex flex-col gap-8">
            <li>
              <h3 className="font-medium">1. Make your copy</h3>
              <p className="mt-2 mb-3 leading-relaxed text-muted">Open the repository and press “Use this template”. Choose private or public.</p>
              <a href={`${LIBRARY_REPO_URL}/generate`} className="text-accent underline underline-offset-4">
                Make a copy on GitHub
              </a>
            </li>
            <li>
              <h3 className="font-medium">2. Clone it and run it</h3>
              <p className="mt-2 mb-3 leading-relaxed text-muted">A page opens. Type your company’s name and pick a look to start from.</p>
              <Command value="node library.mjs" />
            </li>
            <li>
              <h3 className="font-medium">3. Connect your agents</h3>
              <p className="mt-2 leading-relaxed text-muted">Press one button on that page. Teammates clone the same repository and do the same.</p>
            </li>
            <li className="border border-border bg-surface p-5">
              <h3 className="font-medium">Or let your agent do it</h3>
              <p className="mt-2 mb-4 leading-relaxed break-words text-muted">{ask}</p>
              <CopyButton value={ask} label="Copy for your agent" />
            </li>
          </ol>
        </section>
      </div>
    </>
  );
}
