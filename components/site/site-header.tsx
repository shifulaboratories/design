import { HoverLink as Link } from "@/components/site/hover-link";
import { ArrowUpRight } from "lucide-react";
import { Wordmark } from "./logo";
import { KitLink } from "./kit-link";
import { ThemePicker } from "./preview-theme";
import { CommandMenu } from "./command-menu";
import { buildSearchIndex } from "@/lib/search-index";

export const GITHUB_URL = "https://github.com/shifulaboratories/design";

const nav = [
  { label: "Components", href: "/components" },
  { label: "Templates", href: "/templates" },
  { label: "Recipes", href: "/recipes" },
  { label: "Themes", href: "/themes" },
  { label: "Showcase", href: "/showcase" },
  { label: "Docs", href: "/docs" },
  { label: "Resources", href: "/resources" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-5 md:gap-8">
        <Link href="/" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-5 whitespace-nowrap md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="label whitespace-nowrap text-muted transition-colors hover:text-foreground">
              {n.label}
            </Link>
          ))}
          <KitLink />
          <a href={GITHUB_URL} className="label flex items-center gap-1 whitespace-nowrap text-muted transition-colors hover:text-foreground">
            GitHub <ArrowUpRight className="size-3" />
          </a>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3 max-sm:-mr-2">
          <CommandMenu items={buildSearchIndex()} />
          <span className="label hidden whitespace-nowrap text-muted 2xl:inline">Preview theme</span>
          <ThemePicker />
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-border px-5 py-2 whitespace-nowrap [scrollbar-width:none] md:hidden">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="label text-muted">
            {n.label}
          </Link>
        ))}
        <KitLink />
      </nav>
    </header>
  );
}
