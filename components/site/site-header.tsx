import { HoverLink as Link } from "@/components/site/hover-link";
import { Wordmark } from "./logo";
import { CommandMenu } from "./command-menu";

export const GITHUB_URL = "https://github.com/shifulaboratories/shifu-design";

/** Small screens have less room next to the button; the footer links them all. */
const nav = [
  { label: "Components", href: "/components" },
  { label: "Examples", href: "/examples", className: "max-md:hidden" },
  { label: "Docs", href: "/docs", className: "max-[22rem]:hidden" },
  { label: "Resources", href: "/resources", className: "max-lg:hidden" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 max-[27rem]:[&_a>span>span]:sr-only sm:gap-8 sm:px-5">
        <Link href="/" className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <Wordmark />
        </Link>
        <nav aria-label="Site" className="flex items-center gap-3.5 whitespace-nowrap sm:gap-6">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`label whitespace-nowrap text-muted transition-colors hover:text-foreground ${n.className ?? ""}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          <CommandMenu />
          <Link
            href="/library"
            className="label flex h-8 items-center whitespace-nowrap bg-foreground px-3 text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            For business
          </Link>
        </div>
      </div>
    </header>
  );
}
