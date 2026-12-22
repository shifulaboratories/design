import { HoverLink as Link } from "@/components/site/hover-link";
import { Wordmark } from "./logo";
import { CommandMenu } from "./command-menu";
import { buildSearchIndex } from "@/lib/search-index";

export const GITHUB_URL = "https://github.com/shifulaboratories/design";

const nav = [
  { label: "Components", href: "/components" },
  { label: "Examples", href: "/examples" },
  { label: "Docs", href: "/docs" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-8 sm:px-5">
        <Link href="/" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <Wordmark />
        </Link>
        <nav aria-label="Site" className="flex items-center gap-3.5 whitespace-nowrap sm:gap-6">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="label whitespace-nowrap text-muted transition-colors hover:text-foreground">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          <CommandMenu items={buildSearchIndex()} />
        </div>
      </div>
    </header>
  );
}
